// @upfork layout=full-page background=muted
import { Mail } from "@/components/mail"

/** The whole mail client with the demo mailbox, a conversation open. It follows the site's light or dark theme. */
export default function MailDemo() {
  return (
    <div className="h-dvh bg-muted/40 md:p-4 dark:bg-background">
      <Mail defaultThreadId="q4-campaign-review" storageKey="mail-demo" />
    </div>
  )
}
