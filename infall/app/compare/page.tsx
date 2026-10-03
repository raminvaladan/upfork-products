import type { Metadata } from "next";
import type { BlackHoleSettings } from "@/components/black-hole/engine/settings";
import { CompareView, type CompareMode } from "./CompareView";

export const metadata: Metadata = {
  title: "Infall · compare with the reference",
  robots: { index: false },
};

/**
 * Review page: the live render and the reference picture in the same frame, split by a divider you can drag.
 * Query: view=split|render|reference, split=0…1, ui=0 (no labels), q=full (trace every pixel, no frame-rate
 * governor: for stills), s=<base64url JSON of settings to override>.
 */
export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const q = await searchParams;
  const view: CompareMode = q.view === "render" || q.view === "reference" ? q.view : "split";
  const split = typeof q.split === "string" ? Math.min(Math.max(Number(q.split) || 0.5, 0), 1) : 0.5;
  let overrides: Partial<BlackHoleSettings> = {};
  if (typeof q.s === "string") {
    try {
      overrides = JSON.parse(Buffer.from(q.s, "base64url").toString("utf8"));
    } catch {
      overrides = {};
    }
  }
  return (
    <CompareView
      initialView={view}
      initialSplit={split}
      showUi={q.ui !== "0"}
      overrides={overrides}
      adaptive={q.q !== "full"}
    />
  );
}
