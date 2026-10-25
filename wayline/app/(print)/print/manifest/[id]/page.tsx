import type { Metadata } from "next"
import { Manifest } from "@/features/print/manifest"

export const metadata: Metadata = { title: "Driver manifest" }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <Manifest id={id} />
}
