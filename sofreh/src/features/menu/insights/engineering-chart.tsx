"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { ItemThumb } from "../components/item-thumb";
import { POP_THRESHOLD, type EngClass, type Engineering } from "../lib/engineering";

const H = 460;
const PAD = { top: 16, right: 20, bottom: 44, left: 64 };

export const classTone: Record<EngClass, { bg: string; chip: string }> = {
  star: { bg: "var(--success)", chip: "bg-chip-success text-chip-success-foreground" },
  plowhorse: { bg: "var(--warning)", chip: "bg-chip-warning text-chip-warning-foreground" },
  puzzle: { bg: "var(--info)", chip: "bg-chip-info text-chip-info-foreground" },
  dog: { bg: "var(--destructive)", chip: "bg-chip-danger text-chip-danger-foreground" },
};

const nice = (max: number, steps = 4) => {
  const raw = max / steps;
  const mag = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  return { step, max: Math.ceil(max / step) * step };
};

/**
 * The menu-engineering matrix: every dish's cut-out placed by popularity (x) and contribution margin (y),
 * over four tinted quadrants split at the 70 % popularity line and the average margin.
 */
export function EngineeringChart({ data, width }: { data: Engineering; width: number }) {
  const t = useTranslations("menu.insights");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const items = useDb((d) => d.items);
  const w = Math.max(320, width);
  const innerW = w - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const thumb = w < 600 ? 26 : 36;

  const scale = useMemo(() => {
    const xMax = nice(Math.max(2, ...data.rows.map((r) => r.popIndex)) * 1.05);
    const cms = data.rows.map((r) => r.cm);
    const yMaxN = nice(Math.max(1, ...cms) * 1.08);
    const yMin = Math.min(0, ...cms);
    const yMinN = yMin < 0 ? -nice(-yMin, 2).max : 0;
    return { xMax: xMax.max, xStep: xMax.step, yMax: yMaxN.max, yMin: yMinN, yStep: yMaxN.step };
  }, [data.rows]);
  const x = (v: number) => PAD.left + (v / scale.xMax) * innerW;
  const y = (v: number) => PAD.top + (1 - (v - scale.yMin) / (scale.yMax - scale.yMin)) * innerH;
  const xs = Array.from({ length: Math.round(scale.xMax / scale.xStep) + 1 }, (_, i) => i * scale.xStep);
  const ys: number[] = [];
  for (let v = scale.yMin; v <= scale.yMax + 1e-9; v += scale.yStep) ys.push(v);
  const cx = x(POP_THRESHOLD);
  const cy = y(data.avgCm);

  const quads: { cls: EngClass; x: number; y: number; w: number; h: number; lx: number; ly: number; anchor: "start" | "end" }[] = [
    { cls: "puzzle", x: PAD.left, y: PAD.top, w: cx - PAD.left, h: cy - PAD.top, lx: PAD.left + 10, ly: PAD.top + 20, anchor: "start" },
    { cls: "star", x: cx, y: PAD.top, w: PAD.left + innerW - cx, h: cy - PAD.top, lx: PAD.left + innerW - 10, ly: PAD.top + 20, anchor: "end" },
    { cls: "dog", x: PAD.left, y: cy, w: cx - PAD.left, h: PAD.top + innerH - cy, lx: PAD.left + 10, ly: PAD.top + innerH - 10, anchor: "start" },
    { cls: "plowhorse", x: cx, y: cy, w: PAD.left + innerW - cx, h: PAD.top + innerH - cy, lx: PAD.left + innerW - 10, ly: PAD.top + innerH - 10, anchor: "end" },
  ];

  return (
    <div className="relative" style={{ height: H }} dir="ltr" role="img" aria-label={t("chart.label", { count: data.rows.length })}>
      <svg width={w} height={H} className="absolute inset-0 overflow-visible" aria-hidden>
        {quads.map((q) => (
          <g key={q.cls}>
            <rect x={q.x} y={q.y} width={Math.max(0, q.w)} height={Math.max(0, q.h)} fill={classTone[q.cls].bg} opacity={0.07} />
            <text x={q.lx} y={q.ly} textAnchor={q.anchor} className="fill-foreground/60 text-[13px] font-semibold">
              {t(`class.${q.cls}`)}
            </text>
          </g>
        ))}
        {xs.map((v) => (
          <g key={`x${v}`}>
            <line x1={x(v)} x2={x(v)} y1={PAD.top} y2={PAD.top + innerH} className="stroke-border" strokeDasharray="2 4" />
            <text x={x(v)} y={PAD.top + innerH + 16} textAnchor="middle" className="fill-muted-foreground text-[11px] tabular-nums">
              {fmt.number(v, { maximumFractionDigits: 1 })}
            </text>
          </g>
        ))}
        {ys.map((v) => (
          <g key={`y${v}`}>
            <line x1={PAD.left} x2={PAD.left + innerW} y1={y(v)} y2={y(v)} className="stroke-border" strokeDasharray="2 4" />
            <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
              {fmt.money(v, { compact: true })}
            </text>
          </g>
        ))}
        <line x1={cx} x2={cx} y1={PAD.top} y2={PAD.top + innerH} className="stroke-foreground/40" strokeWidth={1.5} />
        <line x1={PAD.left} x2={PAD.left + innerW} y1={cy} y2={cy} className="stroke-foreground/40" strokeWidth={1.5} />
        <text x={PAD.left + innerW / 2} y={H - 6} textAnchor="middle" className="fill-muted-foreground text-[12px] font-medium">
          {t("chart.x")}
        </text>
        <text transform={`translate(14 ${PAD.top + innerH / 2}) rotate(-90)`} textAnchor="middle" className="fill-muted-foreground text-[12px] font-medium">
          {t("chart.y")}
        </text>
      </svg>
      {data.rows.map((r) => {
        const item = items[r.itemId];
        if (!item) return null;
        return (
          <Tooltip key={r.itemId}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => router.push(`/menu/items/${r.itemId}?tab=pricing`)}
                className={cn("absolute grid place-items-center rounded-full transition-transform duration-200 outline-none hover:z-10 hover:scale-125 focus-visible:z-10 focus-visible:scale-125 focus-visible:ring-[3px] focus-visible:ring-primary/40")}
                style={{ left: x(r.popIndex) - thumb / 2, top: y(r.cm) - thumb / 2, width: thumb, height: thumb }}
                aria-label={`${l.t(item.name)}: ${t(`class.${r.cls}`)}`}
              >
                <span className="absolute inset-0 rounded-full opacity-25" style={{ background: classTone[r.cls].bg }} />
                <ItemThumb itemId={r.itemId} size={thumb} plate={false} />
              </button>
            </TooltipTrigger>
            <TooltipContent className="space-y-0.5">
              <p className="font-semibold">{l.t(item.name)}</p>
              <p>{t("chart.tip", { sold: fmt.integer(r.sold), pop: fmt.number(r.popIndex, { maximumFractionDigits: 2 }), cm: fmt.money(r.cm) })}</p>
              <p className="opacity-80">{t(`class.${r.cls}`)} · {t(`action.${r.action}`)}</p>
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
