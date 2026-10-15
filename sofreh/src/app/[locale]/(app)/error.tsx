"use client";

import { SegmentErrorView } from "@/features/system/system-pages";

/** A failing back-office page keeps the shell: sidebar and top bar stay, the page offers Try again. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <SegmentErrorView reset={reset} digest={error.digest} />;
}
