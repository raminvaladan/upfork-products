"use client";

/**
 * The editor's end panel: properties of the selection (a table, an element, or align/distribute for several),
 * and with nothing selected, the zones manager and the shortcut list.
 */
import { AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalDistributeCenter, AlignStartHorizontal, AlignStartVertical, AlignVerticalDistributeCenter, Copy, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { PanZoom } from "../map/use-pan-zoom";
import { useEditor, type Key } from "./editor-store";
import { Field, Geometry } from "./fields";
import { TableProps } from "./table-props";
import type { AlignKind, useEditorCommands } from "./use-editor-commands";
import { ZonesPanel } from "./zones-panel";

const LABELLED = new Set(["door", "bar_counter", "kitchen_pass", "label"]);

function ElementProps({ id }: { id: string }) {
  const t = useTranslations("floor.edit.props");
  const en = useId();
  const fa = useId();
  const el = useEditor((s) => s.layout?.elements[id]);
  const commit = useEditor((s) => s.commit);
  if (!el) return null;
  const setLabel = (lang: "en" | "fa", v: string) =>
    commit((l) => {
      const d = l.elements[id];
      if (d) d.label = { en: d.label?.en ?? "", fa: d.label?.fa ?? "", [lang]: v };
    }, `${id}:label:${lang}`);
  return (
    <div className="space-y-4">
      {LABELLED.has(el.kind) ? (
        <div className="grid grid-cols-2 gap-2.5">
          <Field label={t("labelEn")} htmlFor={en}>
            <Input id={en} dir="ltr" value={el.label?.en ?? ""} onChange={(e) => setLabel("en", e.target.value)} className="h-8 text-sm" />
          </Field>
          <Field label={t("labelFa")} htmlFor={fa}>
            <Input id={fa} dir="rtl" value={el.label?.fa ?? ""} onChange={(e) => setLabel("fa", e.target.value)} className="h-8 text-sm" />
          </Field>
        </div>
      ) : null}
      <Geometry k={`e:${id}`} />
    </div>
  );
}

function IconBtn({ label, onClick, children, kbd }: { label: string; onClick: () => void; children: ReactNode; kbd?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="icon-sm" onClick={onClick} aria-label={label}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {label}
        {kbd ? <span className="ms-1.5 opacity-70">{kbd}</span> : null}
      </TooltipContent>
    </Tooltip>
  );
}

const ALIGN: [AlignKind, ReactNode][] = [
  ["left", <AlignStartVertical key="l" />],
  ["hcenter", <AlignCenterVertical key="hc" />],
  ["right", <AlignEndVertical key="r" />],
  ["top", <AlignStartHorizontal key="t" />],
  ["vcenter", <AlignCenterHorizontal key="vc" />],
  ["bottom", <AlignEndHorizontal key="b" />],
  ["hdist", <AlignHorizontalDistributeCenter key="hd" />],
  ["vdist", <AlignVerticalDistributeCenter key="vd" />],
];

export function PropertiesPanel({ pz, cmd, className }: { pz: PanZoom; cmd: ReturnType<typeof useEditorCommands>; className?: string }) {
  const t = useTranslations("floor.edit");
  const tk = useTranslations("floor.edit.palette");
  const selection = useEditor((s) => s.selection);
  const layout = useEditor((s) => s.layout);
  const one: Key | undefined = selection.length === 1 ? selection[0] : undefined;
  const el = one?.startsWith("e:") ? layout?.elements[one.slice(2)] : undefined;
  const tb = one?.startsWith("t:") ? layout?.tables[one.slice(2)] : undefined;
  const title = tb ? t("props.table", { code: tb.code }) : el ? tk(kindKey(el.kind)) : selection.length ? t("props.many", { n: selection.length }) : t("zones.title");
  const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

  return (
    <aside className={cn("flex flex-col overflow-hidden rounded-lg border bg-card shadow-xs", className)} aria-label={t("props.title")}>
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <h2 className="truncate text-sm font-semibold">{title}</h2>
        {selection.length ? (
          <div className="flex gap-1.5">
            <IconBtn label={t("duplicate")} onClick={cmd.duplicate} kbd={`${mod}D`}>
              <Copy />
            </IconBtn>
            <IconBtn label={t("delete")} onClick={cmd.remove} kbd="Del">
              <Trash2 className="text-destructive-ink" />
            </IconBtn>
          </div>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tb ? <TableProps id={tb.id} /> : null}
        {el ? <ElementProps id={el.id} /> : null}
        {selection.length > 1 ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">{t("props.alignHint")}</p>
            <div className="grid grid-cols-4 gap-1.5">
              {ALIGN.map(([kind, icon]) => (
                <IconBtn key={kind} label={t(`align.${kind}`)} onClick={() => cmd.align(kind)}>
                  {icon}
                </IconBtn>
              ))}
            </div>
          </div>
        ) : null}
        {!selection.length ? (
          <div className="space-y-5">
            <ZonesPanel pz={pz} />
            <div className="space-y-2 border-t pt-4">
              <p className="text-xs font-semibold">{t("keys.title")}</p>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {(
                  [
                    [`${mod}Z`, t("keys.undo")],
                    [`⇧${mod}Z`, t("keys.redo")],
                    [`${mod}D`, t("keys.duplicate")],
                    ["Del", t("keys.delete")],
                    ["← ↑ → ↓", t("keys.nudge")],
                    ["Alt", t("keys.free")],
                    ["Space", t("keys.pan")],
                  ] as const
                ).map(([k, label]) => (
                  <li key={label} className="flex items-center justify-between gap-2">
                    <span>{label}</span>
                    <Kbd>{k}</Kbd>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

export const kindKey = (k: string) => ({ wall: "wall", window: "window", door: "door", bar_counter: "barCounter", kitchen_pass: "kitchenPass", plant: "plant", column: "column", label: "label" })[k] ?? "label";
