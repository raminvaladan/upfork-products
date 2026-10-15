"use client";

import { NotFoundView } from "@/features/system/system-pages";

/** Any unknown address (the catch-all route calls notFound()) and every notFound() below [locale]. */
export default function NotFound() {
  return <NotFoundView />;
}
