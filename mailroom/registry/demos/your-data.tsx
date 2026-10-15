// @upfork layout=full-page background=plain
import { toast } from "sonner"
import { Mail, type MailData } from "@/components/mail"

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString()

/** Your own mailbox: here a small support inbox, with its own labels and people. */
const support: MailData = {
  me: {
    id: "agent",
    name: "Daniel Okafor",
    email: "daniel@support.example",
    kind: "person",
    avatar: "/images/avatars/daniel-okafor.webp",
    role: "Support lead",
  },
  people: [
    {
      id: "priya",
      name: "Priya Shah",
      email: "priya@studio.example",
      kind: "person",
      avatar: "/images/avatars/priya-shah.webp",
      role: "Customer · Studio plan",
    },
    {
      id: "marcus",
      name: "Marcus Reed",
      email: "marcus@northfield.example",
      kind: "person",
      avatar: "/images/avatars/marcus-reed.webp",
      role: "Customer · Team plan",
    },
    {
      id: "sofia",
      name: "Sofia Romano",
      email: "sofia@lumen.example",
      kind: "person",
      avatar: "/images/avatars/sofia-romano.webp",
      role: "Customer · Trial",
    },
    { id: "billing", name: "Billing", email: "billing@support.example", kind: "org", icon: "bank", role: "Payments system" },
  ],
  labels: [
    { id: "urgent", name: "Urgent", color: "pink" },
    { id: "billing", name: "Billing", color: "lime" },
    { id: "feedback", name: "Feedback", color: "violet" },
  ],
  threads: [
    {
      id: "export-failing",
      subject: "CSV export fails on large projects",
      folder: "inbox",
      labels: ["urgent"],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "export-1",
          from: "marcus",
          to: ["agent"],
          date: hoursAgo(1),
          text: `Hi Daniel,

Exporting our main project to CSV stops at about 80% and the file never arrives. Smaller projects export fine.

- Project: Northfield Ops (about 40,000 rows)
- Browser: Chrome on macOS

Could you take a look? Our board report is due tomorrow.

Marcus`,
        },
      ],
    },
    {
      id: "invoice-question",
      subject: "Invoice shows two seats we removed",
      folder: "inbox",
      labels: ["billing"],
      unread: false,
      starred: true,
      muted: false,
      messages: [
        {
          id: "invoice-1",
          from: "priya",
          to: ["agent"],
          date: hoursAgo(5),
          text: `Hello,

This month's invoice still charges for two seats we removed on the 3rd. Could you credit the difference?

Thanks,
Priya`,
        },
        {
          id: "invoice-2",
          from: "agent",
          to: ["priya"],
          date: hoursAgo(4),
          text: `Hi Priya,

You're right, sorry about that. I've asked billing to credit both seats from the 3rd; you'll get a corrected invoice within a day.

Daniel`,
        },
      ],
    },
    {
      id: "credit-issued",
      subject: "Credit note issued for Studio plan",
      folder: "inbox",
      labels: ["billing"],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "credit-1",
          from: "billing",
          to: ["agent"],
          date: hoursAgo(3),
          text: `A credit note of $48.00 was issued to Priya Shah (Studio plan) for two removed seats.

The corrected invoice has been sent to the customer.`,
        },
      ],
    },
    {
      id: "onboarding-feedback",
      subject: "Loving the new onboarding!",
      folder: "inbox",
      labels: ["feedback"],
      unread: false,
      starred: false,
      muted: false,
      messages: [
        {
          id: "feedback-1",
          from: "sofia",
          to: ["agent"],
          date: hoursAgo(26),
          text: `Just wanted to say the new setup tour is great. I had my first workspace running in five minutes.

One idea: let us skip the sample project. We always delete it straight away.

Sofia`,
        },
      ],
    },
  ],
}

export default function YourData() {
  return (
    <div className="h-dvh md:p-4">
      <Mail
        data={support}
        defaultThreadId="export-failing"
        storageKey="mail-demo-support"
        onSend={(draft) => toast("Handed to your API", { description: `“${draft.subject || "(no subject)"}” to ${draft.to.join(", ")}` })}
        onReply={(thread) => toast("Reply handed to your API", { description: thread.subject })}
      />
    </div>
  )
}
