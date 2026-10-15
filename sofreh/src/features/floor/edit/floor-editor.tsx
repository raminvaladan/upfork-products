"use client";

/**
 * Edit mode: the layout editor. Palette at the start, the canvas in the middle, properties (or the zones
 * manager) at the end, and a toolbar with undo/redo, grid snapping, zoom, validation, Discard and Save layout.
 * Everything happens on a local draft; Save writes tables, elements and zones to the db in one change.
 */
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { confirmDialog } from "@/components/domain/confirm";
import { layoutOf } from "@/store/actions/floor";
import { getDb } from "@/store/db";
import { aabb, union, type Rect } from "../geometry";
import { contentRect } from "../map/live-map";
import { usePanZoom } from "../map/use-pan-zoom";
import { useFloorActions } from "../use-floor-actions";
import { useFloorUrl } from "../use-floor-url";
import { EditorCanvas } from "./editor-canvas";
import { useEditor } from "./editor-store";
import { EditorToolbar } from "./editor-toolbar";
import { Palette } from "./palette";
import { PropertiesPanel } from "./properties-panel";
import { useEditorCommands, useEditorKeys } from "./use-editor-commands";
import { useEditorGestures } from "./use-editor-gestures";
import { issueKeys, validate } from "./validation";

export function FloorEditor() {
  const t = useTranslations("floor.edit");
  const url = useFloorUrl();
  const gestureRef = useRef<ReturnType<typeof useEditorGestures> | null>(null);
  const pz = usePanZoom({ canPan: (e) => gestureRef.current?.canPan(e) ?? false, maxK: 4 });
  const gestures = useEditorGestures(pz);
  useEffect(() => {
    gestureRef.current = gestures;
  });
  const cmd = useEditorCommands();
  useEditorKeys(cmd, gestures.finishZone);
  const actions = useFloorActions();
  const layout = useEditor((s) => s.layout);
  const issues = useMemo(() => (layout ? validate(layout) : []), [layout]);
  const bad = useMemo(() => issueKeys(issues), [issues]);

  // A fresh draft from the db every time edit mode opens; dropped when it closes.
  useEffect(() => {
    useEditor.getState().init(layoutOf(getDb()));
    return () => useEditor.setState({ layout: null, base: null, dirty: false, selection: [], past: [], future: [] });
  }, []);

  const bounds = (): Rect | null => {
    const l = useEditor.getState().layout;
    if (!l) return null;
    return union([contentRect(Object.values(l.zones), Object.values(l.elements)), ...Object.values(l.tables).map(aabb)]);
  };
  useEffect(() => {
    if (layout) pz.fit(bounds(), false);
    // Fit once when the draft first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!layout, pz]);

  const save = async () => {
    const l = useEditor.getState().layout;
    if (!l) return;
    if (issues.length) {
      toast.error(t("invalid", { n: issues.length }), { description: t("invalidHint") });
      return;
    }
    if (await actions.saveLayout(l)) {
      useEditor.getState().saved(layoutOf(getDb()));
      toast.success(t("savedToast"), { action: { label: t("backToLive"), onClick: () => url.setMode("live") } });
    }
  };
  const discard = async () => {
    if (!useEditor.getState().dirty) return;
    if (await confirmDialog({ title: t("discardTitle"), description: t("discardBody"), confirmLabel: t("discard"), destructive: true })) useEditor.getState().discard();
  };

  const zone = url.zone !== "all" ? url.zone : undefined;
  return (
    <div className="space-y-3">
      <EditorToolbar pz={pz} issues={issues} onSave={() => void save()} onDiscard={() => void discard()} onFit={() => pz.fit(bounds(), true)} />
      <div className="grid gap-3 xl:h-[calc(100svh-13.5rem)] xl:min-h-[520px] xl:grid-cols-[200px_minmax(0,1fr)_288px]">
        <Palette pz={pz} fallbackZone={zone} className="hidden xl:flex" />
        <div className="flex h-[62svh] min-h-[380px] flex-col overflow-hidden rounded-lg border bg-card shadow-xs xl:h-auto">
          <Palette pz={pz} fallbackZone={zone} strip className="border-b xl:hidden" />
          <div className="min-h-0 flex-1" data-editor-canvas>
            <EditorCanvas pz={pz} gestures={gestures} bad={bad} fallbackZone={zone} />
          </div>
        </div>
        <PropertiesPanel pz={pz} cmd={cmd} />
      </div>
    </div>
  );
}
