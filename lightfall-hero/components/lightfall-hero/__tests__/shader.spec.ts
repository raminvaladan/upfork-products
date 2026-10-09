import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { PALETTES } from "../gl/palettes";
import * as shaders from "../gl/shaders";

type LabWindow = Window & { lightfallReady?: boolean; lightfall?: { current: { getFPS(): number } | null } };

async function lab(page: Page, query: string) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && !m.text().includes("favicon") && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/lab?${query}`);
  await page.waitForFunction(() => (window as LabWindow).lightfallReady === true, null, { timeout: 30_000 });
  return errors;
}

test("every shader compiles and links in Chromium, with no warnings", async ({ page }) => {
  const errors = await lab(page, "still=41.5");
  expect(errors).toEqual([]);
  const logs = await page.evaluate((src) => {
    const gl = document.createElement("canvas").getContext("webgl2")!;
    const out: Record<string, { ok: boolean; log: string }> = {};
    const vs = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vs, src.fullscreenVert);
    gl.compileShader(vs);
    out.fullscreenVert = { ok: !!gl.getShaderParameter(vs, gl.COMPILE_STATUS), log: gl.getShaderInfoLog(vs) ?? "" };
    for (const name of ["sceneFrag", "bloomDownFrag", "bloomUpFrag", "compositeFrag"] as const) {
      const fs = gl.createShader(gl.FRAGMENT_SHADER)!;
      gl.shaderSource(fs, src[name]);
      gl.compileShader(fs);
      const p = gl.createProgram()!;
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      out[name] = {
        ok: !!gl.getShaderParameter(fs, gl.COMPILE_STATUS) && !!gl.getProgramParameter(p, gl.LINK_STATUS),
        log: (gl.getShaderInfoLog(fs) ?? "") + (gl.getProgramInfoLog(p) ?? ""),
      };
    }
    return out;
  }, { ...shaders });
  for (const [name, r] of Object.entries(logs)) {
    expect(r.ok, `${name} compiles`).toBe(true);
    expect(r.log.trim(), `${name} has no warnings`).toBe("");
  }
});

test("holds at least 50 fps at quality medium (1440 × 900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await lab(page, "palette=ledger&quality=medium");
  await page.waitForTimeout(1500);
  const fps = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let n = 0;
        let t0 = 0;
        const step = (t: number) => {
          if (!t0) t0 = t;
          if (++n === 61) resolve(60000 / (t - t0));
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
  );
  console.log(`  ${fps.toFixed(1)} fps over 60 frames`);
  expect(fps).toBeGreaterThanOrEqual(50);
});

for (const theme of ["dark", "light"] as const) {
  for (const p of PALETTES) {
    test(`looks the same: ${p.name}, ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 960, height: 600 });
      await lab(page, `palette=${p.id}&theme=${theme}&still=41.5&quality=high`);
      await page.waitForTimeout(300);
      await expect(page).toHaveScreenshot(`${p.id}-${theme}.png`);
    });
  }
}

/** WCAG relative luminance of an sRGB colour (0..255 channels). */
const lum = (r: number, g: number, b: number) => {
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

for (const theme of ["dark", "light"] as const)
test(`text keeps 4.5:1 against the worst light behind it (${theme} theme, eight moments)`, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((t) => localStorage.setItem("lightfall-demo-theme", t), theme);
  await page.goto("/");
  await page.waitForSelector("section.lf .lf-canvas[data-state='ready']", { timeout: 30_000 });
  await page.waitForTimeout(2200); // entrance done
  // What each text block is, where it is, and the colour it's drawn in (alpha included).
  const blocks = await page.evaluate(() => {
    const hero = document.querySelector("section.lf")!;
    // Computed colours can come back as oklab(… / alpha) (the tokens use color-mix): let a canvas resolve them.
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const rgba = (css: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    // Tight boxes: each line of text as the browser lays it out (a block's own box would include empty space).
    const sel = [".lf-headline .lf-word", ".lf-sub", ".lf-stat dd", ".lf-stat dt", ".lf-trust span"];
    return sel.flatMap((s) =>
      Array.from(hero.querySelectorAll<HTMLElement>(s)).flatMap((el) => {
        // Gradient words: judge both ends of the gradient (--lf-grad-a and --lf-grad-b).
        const accent = el.querySelector<HTMLElement>("[data-accent]");
        const colours = [getComputedStyle(el).color];
        if (accent) {
          colours.length = 0;
          for (const v of ["--lf-grad-a", "--lf-grad-b"]) {
            const probe = document.createElement("span");
            probe.style.color = `var(${v})`;
            accent.append(probe);
            colours.push(getComputedStyle(probe).color);
            probe.remove();
          }
        }
        const opacity = Number(getComputedStyle(el.closest("li") ?? el).opacity);
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = Array.from(range.getClientRects()).filter((r) => r.width > 2 && r.height > 2);
        return colours.flatMap((css) => {
          const [cr, cg, cb, ca] = rgba(css);
          return rects.map((r) => ({ s, x: r.x, y: r.y, w: r.width, h: r.height, rgb: [cr, cg, cb], a: ca * opacity }));
        });
      }),
    );
  });
  // Hide the text itself; keep everything behind it (canvas, scrims).
  await page.addStyleTag({ content: ".lf-copy, .lf-copy * { color: transparent !important; -webkit-text-fill-color: transparent !important; } .lf-copy svg { visibility: hidden } .lf-copy [data-accent] { background: none !important }" });
  let worst = Infinity;
  let where = "";
  for (let k = 0; k < 8; k++) {
    const shot = await page.screenshot();
    const img = sharp(shot);
    const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
    for (const b of blocks) {
      const ls: number[] = [];
      for (let y = Math.max(0, Math.floor(b.y)); y < Math.min(info.height, b.y + b.h); y++)
        for (let x = Math.max(0, Math.floor(b.x)); x < Math.min(info.width, b.x + b.w); x++) {
          const i = (y * info.width + x) * info.channels;
          ls.push(lum(data[i], data[i + 1], data[i + 2]));
        }
      ls.sort((p, q) => p - q);
      // The 98th percentile: the brightest light behind the block, ignoring a few stray pixels.
      const bg = ls[Math.floor(ls.length * 0.98)] ?? 0;
      // Translucent text sits on that same background.
      const t = b.rgb.map((c) => c / 255);
      const bgSrgb = bg <= 0.0031308 ? bg * 12.92 : 1.055 * bg ** (1 / 2.4) - 0.055;
      const eff = lum(...(t.map((c) => (c * b.a + bgSrgb * (1 - b.a)) * 255) as [number, number, number]));
      const ratio = (Math.max(eff, bg) + 0.05) / (Math.min(eff, bg) + 0.05);
      if (ratio < worst) {
        worst = ratio;
        where = `${b.s} at ${Math.round(b.x)},${Math.round(b.y)}`;
      }
    }
    await page.waitForTimeout(260);
  }
  console.log(`  worst contrast ${worst.toFixed(2)}:1 (${where})`);
  expect(worst, where).toBeGreaterThanOrEqual(4.5);
});
