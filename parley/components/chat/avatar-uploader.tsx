"use client"

import * as React from "react"
import { CameraIcon, ImageUpIcon, Trash2Icon, ZoomInIcon, ZoomOutIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import { PersonAvatar } from "./avatars"

const VIEW = 224
const OUT = 256

interface CropState {
  src: string
  w: number
  h: number
  zoom: number
  x: number
  y: number
}

function clampOffset(c: CropState): CropState {
  const base = VIEW / Math.min(c.w, c.h)
  const W = c.w * base * c.zoom
  const H = c.h * base * c.zoom
  return { ...c, x: Math.min(0, Math.max(VIEW - W, c.x)), y: Math.min(0, Math.max(VIEW - H, c.y)) }
}

/** Crops the picked photo to a circle: drag to move, slider (or +/−, arrow keys) to zoom. */
function Cropper({ crop, onChange }: { crop: CropState; onChange: (c: CropState) => void }) {
  const drag = React.useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const base = VIEW / Math.min(crop.w, crop.h)
  const setZoom = (zoom: number) => {
    // Zoom around the centre of the circle.
    const k = zoom / crop.zoom
    const cx = VIEW / 2
    onChange(clampOffset({ ...crop, zoom, x: cx - (cx - crop.x) * k, y: cx - (cx - crop.y) * k }))
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        role="application"
        aria-label="Crop photo: drag or use the arrow keys to move it"
        tabIndex={0}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY, ox: crop.x, oy: crop.y }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          onChange(clampOffset({ ...crop, x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y }))
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 20 : 6
          const d: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
          if (d[e.key]) {
            e.preventDefault()
            onChange(clampOffset({ ...crop, x: crop.x + d[e.key][0], y: crop.y + d[e.key][1] }))
          }
          if (e.key === "+" || e.key === "=") setZoom(Math.min(3, crop.zoom + 0.1))
          if (e.key === "-") setZoom(Math.max(1, crop.zoom - 0.1))
        }}
        className="relative cursor-grab touch-none overflow-hidden rounded-xl bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        style={{ width: VIEW, height: VIEW }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={crop.src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none select-none"
          style={{ left: crop.x, top: crop.y, width: crop.w * base * crop.zoom, height: crop.h * base * crop.zoom }}
        />
        {/* Everything outside the circle is dimmed with the background colour. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_color-mix(in_oklab,var(--background)_70%,transparent)] ring-2 ring-background"
        />
      </div>
      <div className="flex w-full max-w-60 items-center gap-2">
        <ZoomOutIcon aria-hidden className="size-4 text-muted-foreground" />
        <Slider
          aria-label="Zoom"
          min={1}
          max={3}
          step={0.01}
          value={[crop.zoom]}
          onValueChange={(v) => setZoom(Array.isArray(v) ? v[0] : (v as number))}
          className="flex-1"
        />
        <ZoomInIcon aria-hidden className="size-4 text-muted-foreground" />
      </div>
    </div>
  )
}

function exportCrop(c: CropState): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = OUT
      canvas.height = OUT
      const ctx = canvas.getContext("2d")!
      const scale = (VIEW / Math.min(c.w, c.h)) * c.zoom
      ctx.beginPath()
      ctx.arc(OUT / 2, OUT / 2, OUT / 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(img, -c.x / scale, -c.y / scale, VIEW / scale, VIEW / scale, 0, 0, OUT, OUT)
      resolve(canvas.toDataURL("image/webp", 0.9))
    }
    img.src = c.src
  })
}

export function AvatarUploader({
  name,
  value,
  onChange,
}: {
  name: string
  value: string
  onChange: (src: string) => void
}) {
  const [crop, setCrop] = React.useState<CropState | null>(null)
  const [dragOver, setDragOver] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const pick = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return
    const reader = new FileReader()
    reader.onload = () => {
      const src = String(reader.result)
      const img = new window.Image()
      img.onload = () => {
        const base = VIEW / Math.min(img.naturalWidth, img.naturalHeight)
        setCrop(
          clampOffset({
            src,
            w: img.naturalWidth,
            h: img.naturalHeight,
            zoom: 1,
            x: (VIEW - img.naturalWidth * base) / 2,
            y: (VIEW - img.naturalHeight * base) / 2,
          })
        )
      }
      img.src = src
    }
    reader.readAsDataURL(file)
  }

  if (crop) {
    return (
      <div className="rounded-xl border p-4">
        <Cropper crop={crop} onChange={setCrop} />
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setCrop(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={async () => {
              onChange(await exportCrop(crop))
              setCrop(null)
            }}
          >
            Apply crop
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes("Files")) {
          e.preventDefault()
          setDragOver(true)
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        pick(e.dataTransfer.files[0])
      }}
      className={cn(
        "flex items-center gap-4 rounded-xl border border-dashed p-3 transition-colors",
        dragOver ? "border-foreground/50 bg-muted/60" : "border-border"
      )}
    >
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label="Upload a new photo"
        className="group/up relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <PersonAvatar person={{ name, avatar: value }} size={64} />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-foreground/45 text-background opacity-0 transition-opacity group-hover/up:opacity-100 group-focus-visible/up:opacity-100">
          <CameraIcon className="size-5" />
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Profile photo</p>
        <p className="text-xs text-muted-foreground">Click or drop an image. You can crop it next.</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Button type="button" variant="outline" size="xs" onClick={() => inputRef.current?.click()}>
            <ImageUpIcon />
            Upload
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="xs" onClick={() => onChange("")} className="text-muted-foreground">
              <Trash2Icon />
              Remove
            </Button>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          pick(e.target.files?.[0])
          e.target.value = ""
        }}
      />
    </div>
  )
}
