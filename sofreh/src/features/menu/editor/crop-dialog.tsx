"use client";

/* eslint-disable @next/next/no-img-element -- a local preview of the photo being cropped */
import { ZoomIn, ZoomOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cropRect, loadImage, renderCrop, type Crop } from "../lib/image";

const VIEW = 300;

/** Square crop: drag the photo to frame the dish, zoom with the slider (or the wheel). */
export function CropDialog({ src, onCancel, onDone }: { src: string | null; onCancel: () => void; onDone: (dataUrl: string) => void }) {
  const t = useTranslations("menu.editor.media.crop");
  const tc = useTranslations("common.actions");
  const [crop, setCrop] = useState<Crop>({ zoom: 1, x: 0, y: 0 });
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!src) return;
    let live = true;
    void loadImage(src).then((img) => {
      if (!live) return;
      setCrop({ zoom: 1, x: 0, y: 0 });
      setDims({ w: img.naturalWidth, h: img.naturalHeight });
    });
    return () => {
      live = false;
    };
  }, [src]);

  // Where the image sits inside the square view for the current crop.
  const layout = (() => {
    if (!dims) return null;
    const { sx, sy, side } = cropRect(dims.w, dims.h, crop);
    const scale = VIEW / side;
    return { width: dims.w * scale, height: dims.h * scale, left: -sx * scale, top: -sy * scale, freeX: (dims.w - side) * scale, freeY: (dims.h - side) * scale };
  })();

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: crop.x, y: crop.y };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !layout) return;
    const dx = e.clientX - drag.current.px;
    const dy = e.clientY - drag.current.py;
    const nx = layout.freeX ? drag.current.x - (2 * dx) / layout.freeX : 0;
    const ny = layout.freeY ? drag.current.y - (2 * dy) / layout.freeY : 0;
    setCrop((c) => ({ ...c, x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) }));
  };

  const done = async () => {
    if (!src) return;
    setBusy(true);
    try {
      onDone(await renderCrop(src, crop));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!src} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <div
          className="relative mx-auto touch-none overflow-hidden rounded-xl bg-muted shadow-inner select-none"
          style={{ width: VIEW, height: VIEW, cursor: dragging ? "grabbing" : "grab" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => {
            drag.current = null;
            setDragging(false);
          }}
          onWheel={(e) => setCrop((c) => ({ ...c, zoom: Math.max(1, Math.min(3, c.zoom - e.deltaY / 600)) }))}
          dir="ltr"
        >
          {src && layout ? <img src={src} alt="" draggable={false} className="pointer-events-none absolute max-w-none" style={{ width: layout.width, height: layout.height, left: layout.left, top: layout.top }} /> : null}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className="border border-white/25" />
            ))}
          </div>
          <span className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-primary/70 ring-inset" />
        </div>
        <div className="flex items-center gap-3 px-2">
          <ZoomOut className="size-4 text-muted-foreground" />
          <Slider value={[crop.zoom]} min={1} max={3} step={0.01} onValueChange={([z]) => setCrop((c) => ({ ...c, zoom: z }))} aria-label={t("zoom")} />
          <ZoomIn className="size-4 text-muted-foreground" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {tc("cancel")}
          </Button>
          <Button onClick={() => void done()} disabled={!dims || busy}>
            {t("apply")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
