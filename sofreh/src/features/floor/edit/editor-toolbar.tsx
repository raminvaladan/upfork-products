"use client";

/** Editor toolbar: undo/redo, grid snapping, zoom, the validation list, unsaved state, Discard and Save layout. */
import { CircleAlert, CircleCheck, Grid3x3, Maximize, Minus, Plus, Redo2, Save, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { aabb, union } from "../geometry";
import type { PanZoom } from "../map/use-pan-zoom";
import { itemOf, useEditor } from "./editor-store";
import type { Issue } from "./validation";

function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function EditorToolbar({ pz, issues, onSave, onDiscard, onFit }: { pz: PanZoom; issues: Issue[]; onSave: () => void; onDiscard: () => void; onFit: () => void }) {
  const t = useTranslations("floor.edit");
  const fmt = useFormat();
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const snapOn = useEditor((s) => s.snap);
  const dirty = useEditor((s) => s.dirty);
  const ed = useEditor.getState;
  const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

  const focusIssue = (i: Issue) => {
    const l = ed().layout;
    if (!l) return;
    ed().select(i.keys);
    const r = union(i.keys.map((k) => itemOf(l, k)).filter(Boolean).map((x) => aabb(x!)));
    if (r) pz.reveal(r);
  };
  const issueText = (i: Issue) =>
    i.kind === "duplicate" ? t("issues.duplicate", { code: fmt.digits(i.code) }) : i.kind === "overlap" ? t("issues.overlap", { a: fmt.digits(i.a), b: fmt.digits(i.b) }) : i.kind === "party" ? t("issues.party", { code: fmt.digits(i.code) }) : i.kind === "noZone" ? t("issues.noZone", { code: fmt.digits(i.code) }) : t("issues.emptyCode");

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-2 py-1.5 shadow-xs">
      <div className="flex items-center">
        <Tip label={`${t("undo")} ${mod}Z`}>
          <Button variant="ghost" size="icon-sm" disabled={!canUndo} onClick={() => ed().undo()} aria-label={t("undo")}>
            <Undo2 className="rtl:-scale-x-100" />
          </Button>
        </Tip>
        <Tip label={`${t("redo")} ⇧${mod}Z`}>
          <Button variant="ghost" size="icon-sm" disabled={!canRedo} onClick={() => ed().redo()} aria-label={t("redo")}>
            <Redo2 className="rtl:-scale-x-100" />
          </Button>
        </Tip>
      </div>
      <span className="h-5 w-px bg-border" />
      <Tip label={t("snapHint")}>
        <Toggle size="sm" pressed={snapOn} onPressedChange={() => ed().toggleSnap()} aria-label={t("snap")} className="gap-1.5 px-2.5 text-xs">
          <Grid3x3 className="size-4" />
          <span className="hidden sm:inline">{t("snap")}</span>
        </Toggle>
      </Tip>
      <div className="flex items-center">
        <Button variant="ghost" size="icon-sm" onClick={() => pz.zoomBy(0.8)} aria-label={t("zoomOut")}>
          <Minus />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onFit} aria-label={t("fit")}>
          <Maximize />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={() => pz.zoomBy(1.25)} aria-label={t("zoomIn")}>
          <Plus />
        </Button>
      </div>
      <span className="h-5 w-px bg-border" />
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="sm" className={cn("gap-1.5", issues.length ? "text-destructive-ink" : "text-success-ink")}>
            {issues.length ? <CircleAlert /> : <CircleCheck />}
            {issues.length ? t("issueCount", { n: issues.length }) : t("valid")}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-2">
          {issues.length ? (
            <ul className="max-h-72 space-y-0.5 overflow-y-auto">
              {issues.map((i, n) => (
                <li key={n}>
                  <button type="button" onClick={() => focusIssue(i)} className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive-ink" />
                    {issueText(i)}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">{t("validHint")}</p>
          )}
        </PopoverContent>
      </Popover>
      <div className="ms-auto flex items-center gap-2">
        {dirty ? (
          <span className="hidden items-center gap-1.5 text-xs text-warning-ink sm:flex">
            <span className="size-1.5 rounded-full bg-warning" />
            {t("unsaved")}
          </span>
        ) : null}
        <Button variant="ghost" size="sm" disabled={!dirty} onClick={onDiscard}>
          {t("discard")}
        </Button>
        <Button size="sm" disabled={!dirty} onClick={onSave}>
          <Save />
          {t("save")}
        </Button>
      </div>
    </div>
  );
}
