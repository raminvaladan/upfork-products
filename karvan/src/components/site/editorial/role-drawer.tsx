"use client"

import { Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useState } from "react"

import { ShareButton } from "@/components/site/editorial/share-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { partnersApi } from "@/lib/api/people"
import { isEmail, toLatinDigits } from "@/lib/digits"
import type { RoleKind, RoleTeam, RoleWhere } from "@/lib/content/types"
import type { Locale } from "@/lib/i18n/locales"

export type RoleView = {
  slug: string
  team: RoleTeam
  kind: RoleKind
  where: RoleWhere
  title: string
  summary: string
  about: string
  doing: string[]
  need: string[]
  offer: string[]
}

/** The first thing a keyboard can reach is halfway down the text: focus there scrolled the role's opening lines out of sight before anyone had read them. The close button is at the top, and in reach. */
const closeButton = () => document.querySelector<HTMLElement>('[data-role-drawer] [data-slot="sheet-close"]')

/**
 * The role's drawer. Applying is a real form: it writes an `application` row through the overlay, as the partner form does, and shows the row. A person's details stay out of the address, which holds only the role's slug. This chunk arrives on intent, or with a shared link.
 */
export function RoleDrawer({ role, afterApplying, onClose, returnFocus }: { role: RoleView | null; afterApplying: string; onClose: () => void; returnFocus: () => HTMLElement | null }) {
  const t = useTranslations("careers.ui")
  // The last role stays on screen while the drawer slides away.
  const [shown, setShown] = useState(role)
  if (role && role !== shown) setShown(role)
  return (
    <Sheet
      open={role !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {shown ? (
        <SheetContent side="end" className="role-drawer w-full gap-0 p-0 sm:max-w-xl" finalFocus={returnFocus} initialFocus={closeButton} data-role-drawer={shown.slug} data-lenis-prevent="">
          <SheetHeader className="border-b p-5 pe-14">
            <SheetTitle className="type-h3">{shown.title}</SheetTitle>
            <SheetDescription className="flex flex-wrap gap-x-3 gap-y-1">
              <span>{t(`teams.${shown.team}`)}</span>
              <span>{t(`where.${shown.where}`)}</span>
              <span>{t(`kinds.${shown.kind}`)}</span>
            </SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <p className="type-body-md">{shown.about}</p>
            <Block title={t("doing")} items={shown.doing} />
            <Block title={t("need")} items={shown.need} />
            <Block title={t("offer")} items={shown.offer} />
            <div className="mt-4">
              <ShareButton title={shown.title} url={`/careers?role=${shown.slug}`} />
            </div>
            <ApplyForm key={shown.slug} role={shown} after={afterApplying} />
          </div>
        </SheetContent>
      ) : null}
    </Sheet>
  )
}

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mt-5">
      <h3 className="type-h5">{title}</h3>
      <ul className="role-list mt-2">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  )
}

function ApplyForm({ role, after }: { role: RoleView; after: string }) {
  const t = useTranslations("careers.ui")
  const locale = useLocale() as Locale
  const id = useId()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [link, setLink] = useState("")
  const [note, setNote] = useState("")
  const [errors, setErrors] = useState<{ name?: boolean; email?: boolean; send?: boolean }>({})
  const [saved, setSaved] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (saved) {
    return (
      <div role="status" className="contact-saved mt-6" data-role-saved={saved}>
        <p className="flex items-start gap-2.5">
          <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success-text" />
          <span className="font-medium">{t("savedTitle", { role: role.title })}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {t("savedRow")} <code dir="ltr">{saved}</code>
        </p>
        <p className="type-body-sm text-muted-foreground">{after}</p>
      </div>
    )
  }
  return (
    <form
      noValidate
      className="mt-6 flex flex-col gap-3 border-t pt-5"
      data-role-form=""
      onSubmit={(event) => {
        event.preventDefault()
        const next = { name: name.trim().length < 2, email: !isEmail(email) }
        setErrors(next)
        if (next.name || next.email) {
          document.getElementById(`${id}-${next.name ? "name" : "email"}`)?.focus()
          return
        }
        setSaving(true)
        partnersApi
          .apply({ kind: "role", name: name.trim(), email: toLatinDigits(email).trim(), company: null, link: link.trim() || null, country: null, roleSlug: role.slug, message: note.trim(), locale })
          .then((row) => setSaved(row.id))
          .catch(() => setErrors({ send: true }))
          .finally(() => setSaving(false))
      }}
    >
      <h3 className="type-h5">{t("applyTitle")}</h3>
      <div>
        <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-medium">
          {t("name")}
        </label>
        <Input id={`${id}-name`} value={name} autoComplete="name" placeholder={t("namePlaceholder")} onChange={(event) => setName(event.target.value)} aria-invalid={errors.name || undefined} aria-describedby={errors.name ? `${id}-name-error` : undefined} />
        {errors.name ? (
          <p id={`${id}-name-error`} role="alert" className="mt-1 text-sm font-medium text-destructive">
            {t("errorName")}
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-medium">
          {t("email")}
        </label>
        <Input id={`${id}-email`} type="email" dir="ltr" className="ltr-field" value={email} autoComplete="email" placeholder={t("emailPlaceholder")} onChange={(event) => setEmail(event.target.value)} aria-invalid={errors.email || undefined} aria-describedby={errors.email ? `${id}-email-error` : undefined} />
        {errors.email ? (
          <p id={`${id}-email-error`} role="alert" className="mt-1 text-sm font-medium text-destructive">
            {t("errorEmail")}
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor={`${id}-link`} className="mb-1.5 block text-sm font-medium">
          {t("link")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
        </label>
        <Input id={`${id}-link`} type="url" dir="ltr" className="ltr-field" value={link} placeholder="https://example.com" onChange={(event) => setLink(event.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-note`} className="mb-1.5 block text-sm font-medium">
          {t("note")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
        </label>
        <Textarea id={`${id}-note`} rows={3} value={note} placeholder={t("notePlaceholder")} onChange={(event) => setNote(event.target.value)} />
      </div>
      {errors.send ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t("errorSend")}
        </p>
      ) : null}
      <Button type="submit" className="h-11" disabled={saving} data-role-send="">
        {t("send")}
      </Button>
    </form>
  )
}
