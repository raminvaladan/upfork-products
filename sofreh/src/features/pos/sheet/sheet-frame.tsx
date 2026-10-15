"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A dialog on tablets and desktops, a full screen on phones (the modifier sheet, the combo builder).
 * Centred with auto margins rather than translate, so it sits right in RTL too.
 */
export function SheetFrame({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  closeLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  closeLabel: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className={cn(
            "fixed inset-0 z-50 flex flex-col overflow-hidden bg-background shadow-lg outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 md:inset-x-0 md:top-1/2 md:bottom-auto md:mx-auto md:h-[min(780px,calc(100svh-3rem))] md:w-[min(960px,calc(100vw-3rem))] md:-translate-y-1/2 md:rounded-2xl md:border md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=open]:zoom-in-95",
            className,
          )}
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">{description ?? title}</DialogPrimitive.Description>
          {children}
          <DialogPrimitive.Close className="absolute end-2.5 top-2.5 z-10 grid size-11 place-items-center rounded-full bg-card/90 text-foreground shadow-sm ring-1 ring-border backdrop-blur transition-colors hover:bg-muted" aria-label={closeLabel}>
            <X className="size-5" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
