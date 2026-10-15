"use client";

import { Toaster } from "@/components/ui/sonner";
import { usePathname } from "@/i18n/navigation";

/** Toasts sit bottom-end in the back office, and at the top on full-screen touch surfaces where the big buttons are at the bottom. */
export function ToasterHost({ dir }: { dir: "ltr" | "rtl" }) {
  const pathname = usePathname();
  const touch = /^\/(pos|kds|display|m\/)/.test(pathname);
  return <Toaster dir={dir} position={touch ? "top-center" : dir === "rtl" ? "bottom-left" : "bottom-right"} />;
}
