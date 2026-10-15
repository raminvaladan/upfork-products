"use client";

/**
 * Print with a preview first. The layout is shown scaled in a dialog; "Print" renders it alone into
 * #print-root (the app is hidden by print CSS) with the right @page size (80 mm roll or A4).
 *
 *   <PrintPreview open={open} onOpenChange={setOpen} title="Receipt" paper="80mm"><Receipt order={o} /></PrintPreview>
 */
import { Printer } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type Paper = "80mm" | "58mm" | "a4";

const paperWidth: Record<Paper, string> = { "80mm": "80mm", "58mm": "58mm", a4: "210mm" };

export function PrintPreview({
  open,
  onOpenChange,
  title,
  description,
  paper,
  children,
  actions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  paper: Paper;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const t = useTranslations("print");
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!printing) return;
    const style = document.createElement("style");
    style.textContent = `@page { size: ${paper === "a4" ? "A4" : `${paperWidth[paper]} auto`}; margin: ${paper === "a4" ? "12mm" : "0"}; }`;
    document.head.appendChild(style);
    document.documentElement.classList.add("is-printing");
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const id = window.setTimeout(() => window.print(), 60);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("afterprint", done);
      style.remove();
      document.documentElement.classList.remove("is-printing");
    };
  }, [printing, paper]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={cn("max-h-[92vh] gap-0 overflow-hidden p-0", paper === "a4" ? "sm:max-w-4xl" : "sm:max-w-md")}>
          <DialogHeader className="border-b px-5 py-4">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description ?? t("previewHint")}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[68vh] overflow-auto bg-muted/60 px-4 py-6">
            <div
              className={cn("mx-auto bg-white text-[#1F1A16] shadow-lg", paper === "a4" ? "origin-top scale-[0.62] sm:scale-[0.78]" : "")}
              style={{ width: paperWidth[paper], colorScheme: "light" }}
            >
              {children}
            </div>
          </div>
          <DialogFooter className="border-t px-5 py-3">
            {actions}
            <Button onClick={() => setPrinting(true)}>
              <Printer />
              {t("print")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {printing && typeof document !== "undefined"
        ? createPortal(
            <div id="print-root" style={{ width: paperWidth[paper], colorScheme: "light" }}>
              {children}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
