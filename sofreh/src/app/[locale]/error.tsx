"use client";

import { ServerErrorView } from "@/features/system/system-pages";

/** The page-level boundary: "A small kitchen fire — we're on it". */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ServerErrorView reset={reset} digest={error.digest} />;
}
