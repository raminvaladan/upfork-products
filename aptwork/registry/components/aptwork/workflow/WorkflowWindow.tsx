"use client";

import { CircleCheck, CircleX } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Mark } from "@/components/aptwork/brand/Logo";
import type { Flow } from "@/lib/aptwork/data/workflows";
import { cn } from "@/lib/aptwork/cn";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";
import { HintArea } from "./HintArea";
import { WorkflowCanvas } from "./WorkflowCanvas";

const VISIBLE_ROWS = 4;
const PHONE_ROWS = 3;

/**
 * A product window that actually runs its workflow: each step lights up, data travels along the
 * edges, done steps get a check, and the execution log fills in with what happened and how long it took.
 * The run loops while `active` and the window is on screen.
 */
export function WorkflowWindow({
  flow,
  active,
  hint,
  className,
}: {
  flow: Flow;
  active: boolean;
  hint?: string;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const visible = useRef(false);
  const activeRef = useRef(active);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const labels = Object.fromEntries(flow.nodes.map((n) => [n.id, n.label]));

  useGSAP(
    () => {
      const root = rootRef.current!;
      const q = gsap.utils.selector(root);
      const one = (sel: string) => q(sel)[0] as Element | undefined;
      const lits = q("[data-edge]") as unknown as SVGPathElement[];
      lits.forEach((p) => {
        const len = p.getTotalLength();
        p.style.strokeDasharray = `${len}`;
        p.style.strokeDashoffset = `${len}`;
      });
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const rowEl = one("[data-row]") as HTMLElement | undefined;
      const rowH = rowEl?.offsetHeight || 28;
      const packet = one("[data-packet]");

      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.4 });
      // reset everything at the start of each loop (skipping parts this flow doesn't have)
      const reset = (sel: string, vars: gsap.TweenVars) => {
        const els = q(sel);
        if (els.length) tl.set(els, vars, 0);
      };
      tl.set(lits, { opacity: 1, strokeDashoffset: (_i: number, el: SVGPathElement) => el.getTotalLength() }, 0);
      reset("[data-check]", { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      reset("[data-ring]", { opacity: 0, stroke: "#ff8a3d" });
      reset("[data-halo]", { opacity: 0 });
      reset("[data-fail]", { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      reset("[data-rerun]", { opacity: 0, y: 8, scale: 1, transformOrigin: "50% 50%" });
      reset("[data-face-ok]", { opacity: 0 });
      reset("[data-face-err]", { opacity: 1 });
      reset("[data-retag]", { opacity: 0, x: -6 });
      reset("[data-note]", { opacity: 0 });
      reset("[data-row]", { opacity: 0, y: 10 });
      reset("[data-rows]", { y: 0 });
      reset("[data-summary]", { opacity: 0 });
      reset("[data-tool-link]", { stroke: "#ffffff38" });
      reset("[data-tool] circle", { stroke: "#ffffff30" });

      // phones: pan the oversized canvas so the working step stays in view
      const camera = one("[data-camera]") as HTMLElement | undefined;
      const svg = root.querySelector("svg");
      const phone = window.matchMedia("(max-width: 767px)").matches;
      const nodeX = Object.fromEntries(flow.nodes.map((n) => [n.id, n.x]));
      const camX = (x: number) => {
        if (!camera || !svg) return 0;
        const view = camera.parentElement!.clientWidth;
        const cam = camera.getBoundingClientRect();
        const box = svg.getBoundingClientRect();
        const vw = flow.view?.w ?? 1000;
        const vh = flow.view?.h ?? 400;
        const scale = Math.min(box.width / vw, box.height / vh);
        const left = box.left - cam.left + (box.width - vw * scale) / 2;
        return Math.min(0, Math.max(view - cam.width, view / 2 - (left + x * scale)));
      };
      if (phone && camera) tl.set(camera, { x: camX(nodeX[flow.run[0].node]) }, 0);

      let t = 0.45;
      flow.run.forEach((step, i) => {
        const hold = step.hold ?? 0.55;
        if (phone && camera && i > 0) tl.to(camera, { x: camX(nodeX[step.node]), duration: 0.55, ease: "power2.inOut" }, t - 0.45);
        const ring = q(`[data-ring="${step.node}"]`);
        const halo = q(`[data-halo="${step.node}"]`);
        tl.to(ring, { opacity: 1, duration: 0.2 }, t).to(halo, { opacity: 0.32, duration: 0.25 }, t);

        const links = q(`[data-tool-link="${step.node}"]`);
        if (links.length) {
          const circles = q(`[data-tool="${step.node}"] circle`);
          tl.to(links, { stroke: "#ff9b5a", duration: 0.2, stagger: 0.12 }, t + 0.05)
            .to(circles, { stroke: "#ff9b5a", duration: 0.2, stagger: 0.12 }, t + 0.05)
            .to(links, { stroke: "#ffffff38", duration: 0.4 }, t + hold)
            .to(circles, { stroke: "#ffffff30", duration: 0.4 }, t + hold);
        }
        const note = q(`[data-note="${step.node}"]`);
        if (note.length) tl.fromTo(note, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: "back.out(2)" }, t + hold * 0.5);

        const check = q(`[data-check="${step.node}"]`);
        const row = q(`[data-row="${i}"]`);
        const rows = phone ? PHONE_ROWS : VISIBLE_ROWS;
        if (i >= rows) tl.to(q("[data-rows]"), { y: -(i - rows + 1) * rowH, duration: 0.3, ease: "power2.out" }, t + hold);

        if (step.fail) {
          // the first attempt fails…
          const failBadge = q(`[data-fail="${step.node}"]`);
          const pill = q(`[data-rerun="${step.node}"]`);
          tl.to(ring, { stroke: "#ef4444", duration: 0.25 }, t + hold * 0.55)
            .to(failBadge, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)" }, t + hold)
            .to(ring, { opacity: 0, duration: 0.3 }, t + hold)
            .to(halo, { opacity: 0, duration: 0.4 }, t + hold)
            .to(row, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, t + hold);
          t += hold + 0.6;
          // …"Re-run this step" appears and is pressed…
          tl.to(pill, { opacity: 1, y: 0, duration: 0.35, ease: "back.out(2)" }, t)
            .to(pill, { scale: 0.92, duration: 0.12, ease: "power2.in" }, t + 0.95)
            .to(pill, { scale: 1, duration: 0.25, ease: "back.out(3)" }, t + 1.07);
          t += 1.25;
          // …and only that step runs again
          const again = 0.7;
          tl.to(failBadge, { opacity: 0, scale: 0.3, duration: 0.25 }, t)
            .set(ring, { stroke: "#ff8a3d" }, t)
            .to(ring, { opacity: 1, duration: 0.2 }, t)
            .to(halo, { opacity: 0.32, duration: 0.25 }, t)
            .to(check, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)" }, t + again)
            .to(ring, { opacity: 0, duration: 0.3 }, t + again)
            .to(halo, { opacity: 0, duration: 0.4 }, t + again)
            .to(pill, { opacity: 0, y: -8, duration: 0.3 }, t + again + 0.15)
            .to(q(`[data-row="${i}"] [data-face-err]`), { opacity: 0, duration: 0.2 }, t + again)
            .to(q(`[data-row="${i}"] [data-face-ok]`), { opacity: 1, duration: 0.25 }, t + again + 0.08)
            .to(q(`[data-row="${i}"] [data-retag]`), { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }, t + again + 0.12)
            .fromTo(row, { backgroundColor: "rgba(255,138,61,0.18)" }, { backgroundColor: "rgba(255,138,61,0)", duration: 1.4 }, t + again);
          t += again + 0.12;
        } else {
          tl.to(check, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)" }, t + hold)
            .to(ring, { opacity: 0, duration: 0.3 }, t + hold)
            .to(halo, { opacity: 0, duration: 0.4 }, t + hold)
            .to(row, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, t + hold);
          t += hold + 0.12;
        }

        const next = flow.run[i + 1];
        const edge = next ? (one(`[data-edge="${step.node}>${next.node}"]`) as SVGPathElement | undefined) : undefined;
        if (edge && packet) {
          tl.to(edge, { strokeDashoffset: 0, duration: 0.5, ease: "power1.inOut" }, t)
            .set(packet, { opacity: 1 }, t)
            .to(packet, { duration: 0.5, ease: "power1.inOut", motionPath: { path: edge, align: edge, alignOrigin: [0.5, 0.5] } }, t)
            .set(packet, { opacity: 0 }, t + 0.5);
          t += 0.5;
        }
      });
      tl.to(q("[data-summary]"), { opacity: 1, duration: 0.3 }, t);
      tl.to(q("[data-edge], [data-check], [data-note]"), { opacity: 0, duration: 0.5 }, t + 2.4);
      tl.to(q("[data-row]"), { opacity: 0, duration: 0.4 }, t + 2.4);
      tl.to(q("[data-summary]"), { opacity: 0, duration: 0.4 }, t + 2.4);

      if (reduced) {
        // show the finished run, no motion
        tl.progress(0.82).pause();
        tlRef.current = null;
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
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-white/[0.07] px-4 max-md:h-10 max-md:gap-2 max-md:px-3">
        <Mark className="size-4" />
        <span className="truncate text-ap-sm text-white max-md:text-ap-xs">{flow.name}</span>
        <div className="ml-1 flex items-center gap-0.5 rounded-lg bg-white/[0.05] p-0.5 text-ap-xs max-lg:hidden">
          <span className="rounded-md bg-white/10 px-2.5 py-1 text-white">Editor</span>
          <span className="px-2.5 py-1 text-white/50">Executions</span>
        </div>
        <span className="ml-auto flex items-center gap-1.5 font-code text-[11px] whitespace-nowrap text-white/55 max-sm:hidden">
          <span className="size-1.5 rounded-full bg-success shadow-[0_0_8px_#3ddc97]" />
          {flow.runLabel}
        </span>
        <span className="flex h-7 items-center rounded-full bg-gradient-to-br from-fire-400 to-[#ff1f0f] px-3 text-ap-xs whitespace-nowrap text-white shadow-[inset_0_1px_1px_#ffffff40] max-sm:ml-auto">
          Test workflow
        </span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-dots max-md:[mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]">
        {/* on phones the canvas is drawn at twice the width and the camera follows the run */}
        <div data-camera className="absolute inset-y-0 left-0 w-full max-md:w-[210%]">
          <div className="mask-canvas absolute inset-0 px-[3%] py-[2%] max-md:[mask-image:none]">
            <WorkflowCanvas flow={flow} uid={uid} />
          </div>
        </div>
        {hint && <HintArea href="#" text={hint} label={`Open the ${flow.name} template`} />}
      </div>

      <div className="shrink-0 border-t border-white/[0.07] bg-black/25">
        <div className="flex h-8 items-center justify-between px-4 font-code text-[10.5px] tracking-[0.12em] text-white/45 uppercase">
          <span>Execution log</span>
          <span data-summary className="tracking-normal text-success normal-case opacity-0">
            {flow.summary}
          </span>
        </div>
        <div className="h-[calc(4*1.75rem+0.375rem)] overflow-hidden max-md:h-[calc(3*1.75rem+0.375rem)]">
          <div data-rows>
            {flow.run.map((step, i) =>
              step.fail ? (
                <div key={step.node} data-row={i} className="flex h-7 items-center gap-2.5 px-4 text-[13px] opacity-0 max-md:text-[11px]">
                  <span className="relative size-[15px] shrink-0">
                    <CircleCheck data-face-ok size={15} className="absolute inset-0 text-success" />
                    <CircleX data-face-err size={15} className="absolute inset-0 text-[#f87171]" />
                  </span>
                  <span className="shrink-0 text-white">{labels[step.node]}</span>
                  <span className="relative min-w-0 flex-1 truncate">
                    <span data-face-ok className="text-white/45">
                      {step.detail}
                    </span>
                    <span data-face-err className="absolute inset-0 truncate text-[#f87171]">
                      {step.fail.detail}
                    </span>
                  </span>
                  <span data-retag className="shrink-0 rounded-md bg-fire-500/15 px-1.5 py-0.5 font-code text-[10px] text-fire-300">
                    re-run
                  </span>
                  <span className="relative ml-auto shrink-0 font-code text-[12px] max-md:text-[10px]">
                    <span data-face-ok className="text-white/50">
                      {step.took}
                    </span>
                    <span data-face-err className="absolute right-0 text-[#f87171]">
                      {step.fail.took}
                    </span>
                  </span>
                </div>
              ) : (
                <div key={step.node} data-row={i} className="flex h-7 items-center gap-2.5 px-4 text-[13px] opacity-0 max-md:text-[11px]">
                  <CircleCheck size={15} className="shrink-0 text-success" />
                  <span className="shrink-0 text-white">{labels[step.node]}</span>
                  <span className="truncate text-white/45">{step.detail}</span>
                  <span className="ml-auto shrink-0 font-code text-[12px] text-white/50 max-md:text-[10px]">{step.took}</span>
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
