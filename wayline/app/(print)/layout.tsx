import { PrintShell } from "@/components/system/print-shell"

/** Print-optimised documents (labels, manifests, POs): no app shell, `@page` sizing per document. */
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <PrintShell>{children}</PrintShell>
}
