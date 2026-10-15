"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { confirmDialog } from "@/components/domain/confirm";

/**
 * While a form has unsaved changes: closing or reloading the tab asks the browser's question, and following
 * a link inside the app asks ours ("Leave without saving?") before going.
 */
export function useUnsavedGuard(dirty: boolean) {
  const t = useTranslations("menu.editor.unsaved");
  const router = useRouter();
  const bypass = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    bypass.current = false;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (bypass.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      if (bypass.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmDialog({ title: t("title"), description: t("body"), confirmLabel: t("leave"), cancelLabel: t("stay"), destructive: true }).then((ok) => {
        if (!ok) return;
        bypass.current = true;
        router.push(url.pathname + url.search + url.hash);
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, router, t]);

  /** Call before navigating away on purpose (after a save or a discard). */
  return () => {
    bypass.current = true;
  };
}
