"use client"

import * as React from "react"
import Image from "next/image"
import {
  BanIcon,
  BellIcon,
  BellOffIcon,
  Building2Icon,
  CalendarClockIcon,
  Clock3Icon,
  DownloadIcon,
  EraserIcon,
  FlagIcon,
  GlobeIcon,
  LinkIcon,
  LogOutIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  PinIcon,
  PinOffIcon,
  SearchIcon,
  StarIcon,
  StarOffIcon,
  Trash2Icon,
  UserPlusIcon,
  XIcon,
  FileIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PRESENCE_LABEL } from "@/lib/contacts"
import { cn } from "@/lib/utils"
import { ConversationAvatar, PersonAvatar } from "./avatars"
import { ChatScrollArea } from "./chat-scroll-area"
import { commands, nav } from "./commands"
import { FILE_KIND_LABEL, fileKind, formatBytes, formatLastSeen, formatListDate } from "./format"
import { useNow } from "./hooks"
import { IconButton } from "./icon-button"
import { downloadAttachment } from "./message-parts"
import { contactOf, sharedContent } from "./selectors"
import { chat, lastSeenAt, useChat } from "./store"
import type { Contact, Conversation } from "./types"

function InfoRow({ icon: Icon, label, children, href }: { icon: React.ComponentType<{ className?: string }>; label: string; children: React.ReactNode; href?: string }) {
  const content = (
    <>
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium text-muted-foreground">{label}</span>
        <span className="block truncate text-sm">{children}</span>
      </span>
    </>
  )
  return href ? (
    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="flex items-start gap-3 rounded-md px-2 py-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring">
      {content}
    </a>
  ) : (
    <div className="flex items-start gap-3 px-2 py-1.5">{content}</div>
  )
}

function InfoGroup({ children }: { children: React.ReactNode }) {
  return <div className="space-y-0.5 py-2">{children}</div>
}

function QuickAction({ icon: Icon, label, onClick, href }: { icon: React.ComponentType<{ className?: string }>; label: string; onClick?: () => void; href?: string }) {
  const cls =
    "flex w-20 flex-col items-center gap-1.5 rounded-lg py-2 text-xs text-muted-foreground transition-colors outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
  const inner = (
    <>
      <span className="flex size-10 items-center justify-center rounded-full border bg-background text-foreground">
        <Icon className="size-4" />
      </span>
      {label}
    </>
  )
  return href ? (
    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={cls} aria-label={label}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls} aria-label={label}>
      {inner}
    </button>
  )
}

function ActionButton({
  icon: Icon,
  children,
  onClick,
  destructive,
}: {
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
  onClick: () => void
  destructive?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        destructive
          ? "text-destructive hover:bg-destructive/10 focus-visible:ring-destructive/40 dark:hover:bg-destructive/20"
          : "hover:bg-muted"
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {children}
    </button>
  )
}

function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-2 pt-3 pb-1">
      <h4 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{children}</h4>
      {action}
    </div>
  )
}

function SharedTabs({ conversation }: { conversation: Conversation }) {
  const list = useChat((s) => s.messages[conversation.id])
  const { media, files, links } = React.useMemo(() => sharedContent(list), [list])
  const now = useNow(60_000)
  const empty = (text: string) => <p className="px-2 py-6 text-center text-xs text-muted-foreground">{text}</p>
  return (
    <Tabs defaultValue="media" className="gap-2 px-2 pt-2">
      <TabsList className="w-full">
        <TabsTrigger value="media">
          Media <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{media.length}</span>
        </TabsTrigger>
        <TabsTrigger value="files">
          Files <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{files.length}</span>
        </TabsTrigger>
        <TabsTrigger value="links">
          Links <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{links.length}</span>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="media">
        {media.length ? (
          <div className="grid grid-cols-3 gap-1">
            {media.map(({ attachment: a, message }, i) => (
              <button
                key={a.id}
                type="button"
                aria-label={`Open ${a.caption ?? a.name}`}
                onClick={() =>
                  chat.ui({ lightbox: { images: media.map((x) => x.attachment), index: i, senderId: message.senderId, at: message.createdAt } })
                }
                className="relative aspect-square overflow-hidden rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {a.url && (
                  <Image
                    src={a.url}
                    alt={a.caption ?? a.name}
                    fill
                    sizes="100px"
                    unoptimized={!a.url.startsWith("/")}
                    placeholder={a.blurDataURL ? "blur" : "empty"}
                    blurDataURL={a.blurDataURL}
                    className="object-cover transition-transform duration-200 hover:scale-105 motion-reduce:transition-none"
                  />
                )}
              </button>
            ))}
          </div>
        ) : (
          empty("No photos shared yet.")
        )}
      </TabsContent>
      <TabsContent value="files">
        {files.length ? (
          <div className="space-y-0.5">
            {files.map(({ attachment: a, message }) => {
              const kind = fileKind(a)
              return (
                <div key={a.id} className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/60">
                  <span className="flex h-9 w-8 shrink-0 flex-col items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <FileIcon className="size-3.5" />
                    <span className="mt-0.5 font-mono text-[8px] font-semibold">{FILE_KIND_LABEL[kind]}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{a.name}</span>
                    <span className="block font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formatBytes(a.size)} · {formatListDate(message.createdAt, now)}
                    </span>
                  </span>
                  <IconButton label={`Download ${a.name}`} icon={<DownloadIcon />} size="icon-sm" onClick={() => downloadAttachment(a)} />
                </div>
              )
            })}
          </div>
        ) : (
          empty("No files shared yet.")
        )}
      </TabsContent>
      <TabsContent value="links">
        {links.length ? (
          <div className="space-y-0.5">
            {links.map((l, i) => (
              <a
                key={`${l.url}-${i}`}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-md px-2 py-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <LinkIcon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{l.title}</span>
                  <span className="block truncate font-mono text-[11px] text-muted-foreground">{l.domain}</span>
                </span>
              </a>
            ))}
          </div>
        ) : (
          empty("No links shared yet.")
        )}
      </TabsContent>
    </Tabs>
  )
}

function ContactDetails({ conversation, contact }: { conversation: Conversation; contact: Contact }) {
  const conversations = useChat((s) => s.conversations)
  const contacts = useChat((s) => s.contacts)
  const me = useChat((s) => s.me)
  const startedAt = useChat((s) => s.startedAt)
  const now = useNow()
  const muted = conversation.mutedUntil > now
  const mutual = conversations.filter((c) => c.kind === "group" && !c.archived && c.memberIds.includes(contact.id))
  const status = conversation.blocked
    ? "Blocked"
    : contact.presence === "offline"
      ? formatLastSeen(lastSeenAt(contact, startedAt), now)
      : PRESENCE_LABEL[contact.presence]

  return (
    <>
      <div className="flex flex-col items-center px-6 pt-6 pb-2 text-center">
        <PersonAvatar person={contact} size={96} presence={conversation.blocked ? undefined : contact.presence} />
        <h3 className="mt-3 text-lg leading-6 font-semibold">{contact.name}</h3>
        <p className="text-sm text-muted-foreground">{contact.role}</p>
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">{status}</p>
        <div className="mt-4 flex justify-center gap-1">
          <QuickAction icon={MailIcon} label="Email" href={`mailto:${contact.email}`} />
          <QuickAction icon={PhoneIcon} label="Call" onClick={() => chat.ui({ call: { conversationId: conversation.id, video: false } })} />
          <QuickAction icon={GlobeIcon} label="Website" href={contact.website} />
        </div>
        <p className="mt-4 text-sm leading-6 text-foreground/90">{contact.bio}</p>
      </div>

      <div className="px-3">
        <div className="divide-y">
          <InfoGroup>
            <InfoRow icon={MailIcon} label="Email" href={`mailto:${contact.email}`}>
              {contact.email}
            </InfoRow>
            <InfoRow icon={PhoneIcon} label="Phone" href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>
              {contact.phone}
            </InfoRow>
            <InfoRow icon={GlobeIcon} label="Website" href={contact.website}>
              {contact.website.replace(/^https?:\/\//, "")}
            </InfoRow>
          </InfoGroup>
          <InfoGroup>
            <InfoRow icon={Building2Icon} label="Company">
              {contact.company}
            </InfoRow>
            <InfoRow icon={FlagIcon} label="Country">
              {contact.country}
            </InfoRow>
            <InfoRow icon={Clock3Icon} label="Timezone">
              {contact.timezone}
            </InfoRow>
          </InfoGroup>
          <InfoGroup>
            <InfoRow icon={MapPinIcon} label="Location">
              {contact.location}
            </InfoRow>
            <InfoRow icon={CalendarClockIcon} label="Availability">
              {contact.availability}
            </InfoRow>
          </InfoGroup>
          <div className="py-3">
            <SectionTitle>Tags</SectionTitle>
            <div className="flex flex-wrap gap-1.5 px-2 pt-1">
              {contact.tags.map((t) => (
                <Badge key={t} variant="secondary" className="rounded-full">
                  {t}
                </Badge>
              ))}
            </div>
          </div>
          {mutual.length > 0 && (
            <div className="py-2">
              <SectionTitle>Mutual groups · {mutual.length}</SectionTitle>
              {mutual.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => nav.open(g.id)}
                  className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ConversationAvatar conversation={g} contacts={contacts} me={me} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{g.name}</span>
                    <span className="block text-xs text-muted-foreground">{g.memberIds.length} members</span>
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="py-2">
            <SharedTabs conversation={conversation} />
          </div>
          <div className="space-y-0.5 py-3">
            <ActionButton icon={muted ? BellIcon : BellOffIcon} onClick={() => commands.toggleMute(conversation.id)}>
              {muted ? "Unmute notifications" : "Mute notifications"}
            </ActionButton>
            <ActionButton icon={conversation.pinned ? PinOffIcon : PinIcon} onClick={() => commands.togglePin(conversation.id)}>
              {conversation.pinned ? "Unpin conversation" : "Pin conversation"}
            </ActionButton>
            <ActionButton icon={conversation.favourite ? StarOffIcon : StarIcon} onClick={() => commands.toggleFavourite(conversation.id)}>
              {conversation.favourite ? "Remove from favourites" : "Add to favourites"}
            </ActionButton>
          </div>
          <div className="space-y-0.5 py-3">
            <ActionButton icon={EraserIcon} destructive onClick={() => commands.clearChat(conversation.id)}>
              Clear chat
            </ActionButton>
            <ActionButton icon={BanIcon} destructive onClick={() => commands.blockContact(contact.id)}>
              {conversation.blocked ? "Unblock contact" : "Block contact"}
            </ActionButton>
            <ActionButton icon={Trash2Icon} destructive onClick={() => commands.deleteContact(contact.id)}>
              Delete contact
            </ActionButton>
          </div>
        </div>
      </div>
    </>
  )
}

function GroupDetails({ conversation }: { conversation: Conversation }) {
  const contacts = useChat((s) => s.contacts)
  const me = useChat((s) => s.me)
  const now = useNow()
  const [query, setQuery] = React.useState("")
  const muted = conversation.mutedUntil > now
  const people = conversation.memberIds
    .map((id) => (id === "me" ? me : contacts[id]))
    .filter(Boolean)
    .sort((a, b) => (a.id === "me" ? -1 : b.id === "me" ? 1 : a.name.localeCompare(b.name)))
  const shown = people.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
  const online = people.filter((p) => p.presence === "online").length
  const toggleRow = "flex h-10 items-center justify-between gap-3 rounded-lg px-3 text-sm font-medium"

  return (
    <>
      <div className="flex flex-col items-center px-6 pt-6 pb-4 text-center">
        <ConversationAvatar conversation={conversation} contacts={contacts} me={me} size={96} />
        <h3 className="mt-3 text-lg leading-6 font-semibold">{conversation.name}</h3>
        <p className="text-sm text-muted-foreground">
          {people.length} members · {online} online
        </p>
        {conversation.description && <p className="mt-3 text-sm leading-6 text-foreground/90">{conversation.description}</p>}
      </div>
      <div className="divide-y px-3">
        <div className="space-y-0.5 py-2">
          <label className={toggleRow}>
            <span className="flex items-center gap-3">
              <BellOffIcon aria-hidden className="size-4 text-muted-foreground" />
              Mute notifications
            </span>
            <Switch checked={muted} onCheckedChange={(v) => commands.mute(conversation.id, v ? "always" : null)} />
          </label>
          <label className={toggleRow}>
            <span className="flex items-center gap-3">
              <PinIcon aria-hidden className="size-4 text-muted-foreground" />
              Pin conversation
            </span>
            <Switch checked={conversation.pinned} onCheckedChange={() => commands.togglePin(conversation.id)} />
          </label>
          <label className={toggleRow}>
            <span className="flex items-center gap-3">
              <StarIcon aria-hidden className="size-4 text-muted-foreground" />
              Favourite
            </span>
            <Switch checked={conversation.favourite} onCheckedChange={() => commands.toggleFavourite(conversation.id)} />
          </label>
        </div>
        <div className="py-2">
          <SectionTitle
            action={
              <button
                type="button"
                onClick={() => chat.ui({ invite: { open: true, conversationId: conversation.id } })}
                className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserPlusIcon className="size-3.5" />
                Add members
              </button>
            }
          >
            Members · {people.length}
          </SectionTitle>
          <label className="relative mx-2 mt-1 mb-1 block">
            <span className="sr-only">Search members</span>
            <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search members"
              className="h-8 w-full rounded-md border border-input bg-transparent pr-2 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </label>
          <ul className="pt-1">
            {shown.map((p) => {
              const isMe = p.id === "me"
              const admin = conversation.adminIds.includes(p.id)
              const dm = !isMe ? chat.get().conversations.find((c) => c.kind === "dm" && c.contactId === p.id) : undefined
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={isMe}
                    onClick={() => {
                      if (dm) nav.open(dm.id)
                    }}
                    className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left outline-none enabled:hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <PersonAvatar person={p} size={32} presence={p.presence} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {p.name}
                        {isMe && <span className="text-muted-foreground"> (you)</span>}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {PRESENCE_LABEL[p.presence]} · {p.role}
                      </span>
                    </span>
                    <Badge variant={admin ? "default" : "outline"} className="rounded-full">
                      {admin ? "Admin" : "Member"}
                    </Badge>
                  </button>
                </li>
              )
            })}
            {!shown.length && <li className="px-2 py-4 text-center text-xs text-muted-foreground">No members match ‘{query}’.</li>}
          </ul>
        </div>
        <div className="py-2">
          <SharedTabs conversation={conversation} />
        </div>
        <div className="space-y-0.5 py-3">
          <ActionButton icon={EraserIcon} destructive onClick={() => commands.clearChat(conversation.id)}>
            Clear chat
          </ActionButton>
          <ActionButton icon={LogOutIcon} destructive onClick={() => commands.leaveGroup(conversation.id)}>
            Leave group
          </ActionButton>
        </div>
      </div>
    </>
  )
}

function DefaultTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return <h2 className={className}>{children}</h2>
}

/** Contact or group details: the third pane on wide screens, a sheet below `xl`. */
export function DetailsContent({
  conversation,
  onClose,
  Title,
}: {
  conversation: Conversation
  onClose: () => void
  Title?: React.ComponentType<{ className?: string; children: React.ReactNode }>
}) {
  const contacts = useChat((s) => s.contacts)
  const contact = contactOf(conversation, contacts)
  const TitleTag = Title ?? DefaultTitle
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b pr-2 pl-4">
        <TitleTag className="text-lg font-semibold tracking-tight">{conversation.kind === "group" ? "Group info" : "Contact info"}</TitleTag>
        <IconButton label="Close details" icon={<XIcon />} onClick={onClose} />
      </header>
      <ChatScrollArea className="min-h-0 flex-1" viewportClassName="pb-6">
        {conversation.kind === "group" ? (
          <GroupDetails conversation={conversation} />
        ) : contact ? (
          <ContactDetails conversation={conversation} contact={contact} />
        ) : (
          <p className="p-6 text-center text-sm text-muted-foreground">This contact was deleted.</p>
        )}
      </ChatScrollArea>
    </div>
  )
}

