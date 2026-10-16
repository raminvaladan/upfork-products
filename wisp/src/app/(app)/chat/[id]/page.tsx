import { PageFrame } from "@/components/shell/page-frame"

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <PageFrame>
      <div className="p-10 text-center text-muted-foreground">Chat {id} (phase 3)</div>
    </PageFrame>
  )
}
