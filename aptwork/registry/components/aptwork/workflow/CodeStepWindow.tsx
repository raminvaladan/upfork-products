"use client";

import { CodeXml } from "lucide-react";
import { useEffect, useRef } from "react";
import { Mark } from "@/components/aptwork/brand/Logo";
import { cn } from "@/lib/aptwork/cn";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

type Tok = [tone: "kw" | "id" | "fn" | "op" | "num" | "str" | "prop", text: string];

const CODE: Tok[][] = [
  [["kw", "const "], ["id", "items"], ["op", " = "], ["fn", "$input"], ["op", "."], ["fn", "all"], ["op", "();"]],
  [["kw", "return "], ["id", "items"], ["op", "."], ["fn", "map"], ["op", "(("], ["id", "item"], ["op", ") => {"]],
  [["op", "  "], ["kw", "const "], ["op", "{ "], ["id", "email"], ["op", ", "], ["id", "plan"], ["op", ", "], ["id", "seats"], ["op", " } = "], ["id", "item"], ["op", "."], ["prop", "json"], ["op", ";"]],
  [["op", "  "], ["kw", "const "], ["id", "tier"], ["op", " = "], ["id", "seats"], ["op", " > "], ["num", "50"], ["op", " ? "], ["str", "'enterprise'"], ["op", " : "], ["id", "plan"], ["op", ";"]],
  [["op", "  "], ["kw", "return "], ["op", "{"]],
  [["op", "    "], ["prop", "json"], ["op", ": {"]],
  [["op", "      "], ["prop", "email"], ["op", ": "], ["id", "email"], ["op", "."], ["fn", "toLowerCase"], ["op", "(),"]],
  [["op", "      "], ["prop", "tier"], ["op", ","]],
  [["op", "      "], ["prop", "score"], ["op", ": "], ["id", "Math"], ["op", "."], ["fn", "round"], ["op", "("], ["id", "seats"], ["op", " * "], ["num", "1.4"], ["op", "),"]],
  [["op", "    },"]],
  [["op", "  };"]],
  [["op", "});"]],
];

const TONE: Record<Tok[0], string> = {
  kw: "text-[#c792ea]",
  id: "text-[#e9e4f0]",
  fn: "text-[#82aaff]",
  op: "text-white/55",
  num: "text-[#ff9b5a]",
  str: "text-[#c3e88d]",
  prop: "text-[#ffcb8b]",
};

const INPUT = [
  ["email", "Dana@Lumen.io"],
  ["plan", "pro"],
  ["seats", "64"],
  ["email", "omar@orbitel.net"],
  ["plan", "starter"],
  ["seats", "8"],
];
const OUTPUT: [string, string, string?][] = [
  ["email", "dana@lumen.io"],
  ["tier", "enterprise", "text-[#3ddc97]"],
  ["score", "90", "text-[#ff9b5a]"],
  ["email", "omar@orbitel.net"],
  ["tier", "starter", "text-[#3ddc97]"],
  ["score", "11", "text-[#ff9b5a]"],
];

/**
 * A code step at work: the cursor runs down the JavaScript, the input rows light up as they are read,
 * "Test step" is pressed and the output fills in, row by row. Loops while `active` and on screen.
 */
export function CodeStepWindow({ active, className }: { active: boolean; className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const activeRef = useRef(active);
  const visible = useRef(false);

  useGSAP(
    () => {
      const q = gsap.utils.selector(rootRef.current);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const lines = q("[data-line]");
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.2 });
      tl.set(q("[data-out]"), { opacity: 0, x: -8 }, 0)
        .set(q("[data-in]"), { backgroundColor: "rgba(255,255,255,0)" }, 0)
        .set(q("[data-cursor]"), { opacity: 0, y: 0 }, 0)
        .set(q("[data-done]"), { opacity: 0, y: 4 }, 0)
        .set(q("[data-test]"), { scale: 1 }, 0);

      // "Test step" is pressed
      tl.to(q("[data-test]"), { scale: 0.92, duration: 0.12, ease: "power2.in" }, 0.6).to(q("[data-test]"), { scale: 1, duration: 0.3, ease: "back.out(3)" }, 0.72);

      // the run cursor walks down the code; the input rows flash as they are read
      const lineH = (lines[0] as HTMLElement | undefined)?.offsetHeight ?? 22;
      tl.to(q("[data-cursor]"), { opacity: 1, duration: 0.15 }, 0.85);
      lines.forEach((_, i) => {
        tl.to(q("[data-cursor]"), { y: i * lineH, duration: 0.12, ease: "power1.inOut" }, 0.85 + i * 0.13);
      });
      q("[data-in]").forEach((row, i) => {
        tl.to(row, { backgroundColor: "rgba(255,138,61,0.14)", duration: 0.15 }, 0.95 + i * 0.12).to(row, { backgroundColor: "rgba(255,255,255,0)", duration: 0.5 }, 1.15 + i * 0.12);
      });
      const end = 0.85 + lines.length * 0.13;
      tl.to(q("[data-cursor]"), { opacity: 0, duration: 0.3 }, end);

      // the output fills in
      tl.to(q("[data-out]"), { opacity: 1, x: 0, duration: 0.35, stagger: 0.09, ease: "power2.out" }, end + 0.05);
      tl.to(q("[data-done]"), { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, end + 0.3);
      // hold, then clear for the next loop
      tl.to(q("[data-out], [data-done]"), { opacity: 0, duration: 0.4 }, end + 3.6);

      if (reduced) {
        tl.progress(0.7).pause();
        return;
      }
      tlRef.current = tl;
      if (activeRef.current && visible.current) tl.play(0);
    },
    { scope: rootRef },
  );

  useEffect(() => {
    activeRef.current = active;
    const tl = tlRef.current;
    if (!tl) return;
    if (active && visible.current) tl.restart();
    else tl.pause();
  }, [active]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible.current = entry.isIntersecting;
        const tl = tlRef.current;
        if (!tl) return;
        if (entry.isIntersecting && activeRef.current) {
          if (tl.paused()) tl.play();
        } else tl.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      className={cn("flex h-full flex-col overflow-hidden rounded-window border border-white/10 bg-navy-900 text-left shadow-window", className)}
    >
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-white/[0.07] px-4 max-md:h-10 max-md:px-3">
        <Mark className="size-[18px] text-white" />
        <span className="text-ap-sm text-white max-md:text-ap-xs">Lead scoring</span>
        <div className="ml-1 flex items-center gap-0.5 rounded-lg bg-white/[0.05] p-0.5 text-ap-xs max-sm:hidden">
          <span className="rounded-md bg-white/10 px-2.5 py-1 text-white">Editor</span>
          <span className="px-2.5 py-1 text-white/50">Executions</span>
        </div>
        <span
          data-test
          className="ml-auto flex h-7 items-center rounded-full bg-gradient-to-br from-fire-400 to-[#ff1f0f] px-3 text-ap-xs whitespace-nowrap text-white shadow-[inset_0_1px_1px_#ffffff40]"
        >
          Test step
        </span>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[0.9fr_1.95fr_0.9fr] gap-2.5 p-3 max-md:grid-cols-1 max-md:p-2">
        {/* input */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.02] max-md:hidden">
          <p className="px-3 py-2.5 font-code text-[10px] tracking-[0.14em] text-white/40">INPUT</p>
          {INPUT.map(([k, v], i) => (
            <div key={i} data-in className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-3 py-[7px] text-[12px] max-md:text-[10px]">
              <span className="text-white/45">{k}</span>
              <span className={cn("truncate", k === "seats" ? "text-[#ff9b5a]" : "text-white/85")}>{v}</span>
            </div>
          ))}
        </div>

        {/* code */}
        <div className="relative flex min-h-0 flex-col overflow-hidden rounded-xl border border-fire-600/45 bg-black/25 shadow-[0_0_0_1px_#ff4d2e14,0_0_40px_-12px_#ff4d2e55]">
          <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2.5 text-[12px] text-white">
            <CodeXml size={14} className="text-fire-300" />
            Code
            <span data-done className="ml-2 rounded-full bg-success/12 px-2 py-0.5 font-code text-[10px] text-success">
              Succeeded · 4 ms
            </span>
            <span className="ml-auto font-code text-[10px] text-white/40">JavaScript</span>
          </div>
          <div className="relative px-3 pt-3 font-code text-[11.5px] leading-[22px] max-xl:text-[10.5px] max-xl:leading-[20px] max-md:text-[10.5px] max-md:leading-[19px]">
            <span data-cursor className="pointer-events-none absolute top-3 right-2 left-1 h-[22px] rounded-md bg-fire-500/12 opacity-0 shadow-[inset_2px_0_0_#ff8a3d] max-xl:h-[20px] max-md:h-[19px]" />
            {CODE.map((line, i) => (
              <div key={i} data-line className="relative whitespace-pre">
                {line.map(([tone, text], j) => (
                  <span key={j} className={TONE[tone]}>
                    {text}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* output */}
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.02] max-md:hidden">
          <p className="px-3 py-2.5 font-code text-[10px] tracking-[0.14em] text-white/40">OUTPUT</p>
          {OUTPUT.map(([k, v, tone], i) => (
            <div key={i} data-out className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-3 py-[7px] text-[12px] opacity-0">
              <span className="text-white/45">{k}</span>
              <span className={cn("truncate", tone ?? "text-white/85")}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
