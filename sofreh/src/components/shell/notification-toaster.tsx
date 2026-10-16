"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { useDb, useReady } from "@/store/hooks";

/** High-priority events (a late ticket, a bill request, an 86) also pop a toast, once, in every tab. */
export function NotificationToaster() {
  const ready = useReady();
  const notifications = useDb((d) => d.notifications);
  const seen = useRef<Set<string> | null>(null);
  const l = useL();
  const router = useRouter();
  useEffect(() => {
    if (!ready || !notifications) return;
    if (!seen.current) {
      seen.current = new Set(Object.keys(notifications));
      return;
    }
    for (const n of Object.values(notifications)) {
      if (seen.current.has(n.id)) continue;
      seen.current.add(n.id);
      if (n.priority !== "high" || n.read) continue;
      toast(l.tn(n.title), {
        description: l.tn(n.body),
        action: n.link ? { label: "→", onClick: () => router.push(n.link!) } : undefined,
      });
    }
  }, [notifications, ready, l, router]);
  return null;
}
