"use client"

import { Check, CircleCheck, Copy, Gift, LoaderCircle, MessageSquareText, Plane, Share2, Sparkles, Ticket, Users } from "lucide-react"
import dynamic from "next/dynamic"
import { useLocale, useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { requestId, Section } from "@/components/account/kit"
import { AccountGate, AccountPageHead, Bone, useAccountMoney } from "@/components/account/parts"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { EARN_WAYS, POINT_CENTS, REDEEM_CATALOG, REFERRAL_FRIEND_CENTS, REFERRAL_POINTS, type RedeemItem } from "@/lib/account/programme"
import type { AccountRows } from "@/lib/account/rows"
import { REWARD_TIERS, rewardStanding } from "@/lib/account/trips"
import { myKarvanApi } from "@/lib/api/people"
import { digest } from "@/lib/auth/hash"
import { copyText } from "@/lib/copy-text"
import { formatMoney } from "@/lib/currency"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { RewardEvent } from "@/lib/schemas/people"
import { cn } from "@/lib/utils"

const Qr = dynamic(() => import("@/components/site/checkout/booking-qr").then((module) => module.BookingQr), { ssr: false, loading: () => <span className="block size-36 rounded-control bg-muted" /> })

/** The benefits table (§9.6): each row is a promise the console would honour, listed for Ramin (PROGRESS, P6b, open questions). */
const BENEFITS: { id: "points" | "redeem" | "waitlist" | "coordinator" | "upgrade" | "welcome"; from: (typeof REWARD_TIERS)[number]["id"] }[] = [
  { id: "points", from: "explorer" },
  { id: "redeem", from: "explorer" },
  { id: "waitlist", from: "voyager" },
  { id: "coordinator", from: "voyager" },
  { id: "upgrade", from: "nomad_elite" },
  { id: "welcome", from: "nomad_elite" },
]
const tierIndex = (id: string) => REWARD_TIERS.findIndex((tier) => tier.id === id)

/** A referral code from the customer's id, hashed, so the link carries nothing that names anyone (LESSONS P6a.7). */
export const referralCode = (customerId: string) => digest(`referral:${customerId}`).replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase()

/**
 * The tier hero: where you are on Explorer → Voyager → Nomad Elite, from `rewardStanding`, the tier card's own sum, so both always say
 * the same numbers. One figure large (what you can spend), one sentence about the next tier, and a track with the thresholds: progress
 * without a countdown, a confetti burst or a red "only N left" (LESSONS P6b.5).
 */
function TierHero({ rows }: { rows: AccountRows }) {
  const t = useTranslations("account.rewards.hero")
  const locale = useLocale() as Locale
  const standing = rewardStanding(rows.rewards)
  const n = (value: number) => formatNumber(locale, value)
  const at = tierIndex(standing.tier.id)
  const max = REWARD_TIERS.at(-1)?.min ?? 1
  const along = Math.min(1, standing.lifetime / max)
  return (
    <section className="tier-hero" aria-labelledby="tier-title" data-tier={standing.tier.id} data-balance={standing.balance} data-lifetime={standing.lifetime}>
      <div className="grid grid-cols-1 gap-1">
        <p className="type-overline tier-overline">{t("overline")}</p>
        <h2 id="tier-title" className="type-h2">
          {standing.tier.name[locale]}
        </h2>
        <p className="tier-lead">{standing.next ? t("toNext", { points: n(standing.toNext), tier: standing.next.name[locale] }) : t("top")}</p>
      </div>
      <dl className="tier-figures">
        <div>
          <dt>{t("balance")}</dt>
          <dd className="tier-figure" data-points-balance={standing.balance}>
            {n(standing.balance)}
          </dd>
        </div>
        <div>
          <dt>{t("lifetime")}</dt>
          <dd className="tier-figure-small">{n(standing.lifetime)}</dd>
        </div>
      </dl>
      <div className="tier-track" role="img" aria-label={t("trackLabel", { points: n(standing.lifetime), tier: standing.tier.name[locale] })}>
        <span className="tier-track-fill" style={{ inlineSize: `${(along * 100).toFixed(2)}%` }} />
        {REWARD_TIERS.map((tier, index) => (
          <span key={tier.id} className="tier-stop" data-reached={index <= at ? "" : undefined} style={{ insetInlineStart: `${((tier.min / max) * 100).toFixed(2)}%` }}>
            <span className="tier-stop-dot" />
            <span className="tier-stop-name">{tier.name[locale]}</span>
            <span className="tier-stop-min">{t("from", { points: n(tier.min) })}</span>
          </span>
        ))}
      </div>
    </section>
  )
}

function Benefits({ current }: { current: string }) {
  const t = useTranslations("account.rewards.benefits")
  const locale = useLocale() as Locale
  const at = tierIndex(current)
  return (
    <Section id="benefits" title={t("title")} lead={t("lead")}>
      <div className="account-card tx-card">
        <table className="benefits-table">
          <caption className="sr-only">{t("caption")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("benefit")}</th>
              {REWARD_TIERS.map((tier, index) => (
                <th key={tier.id} scope="col" data-current={index === at ? "" : undefined}>
                  {tier.name[locale]}
                  {index === at ? <span className="block text-[0.6875rem] font-medium text-primary-text">{t("you")}</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {BENEFITS.map((row) => (
              <tr key={row.id}>
                <th scope="row">{t(`rows.${row.id}`)}</th>
                {REWARD_TIERS.map((tier, index) => {
                  const has = index >= tierIndex(row.from)
                  return (
                    <td key={tier.id} data-current={index === at ? "" : undefined}>
                      {has ? <Check aria-label={t("yes")} className="mx-auto size-4 text-success-text" /> : <span aria-label={t("no")} className="block text-center text-muted-foreground">–</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  )
}

function Earn() {
  const t = useTranslations("account.rewards.earn")
  const locale = useLocale() as Locale
  const { money } = useAccountMoney()
  const icons = { trip: Plane, review: MessageSquareText, referral: Users }
  const links = { trip: "/tours", review: "/account/reviews", referral: "#referral" }
  return (
    <Section id="earn" title={t("title")} lead={t("lead")}>
      <ul className="earn-grid">
        {EARN_WAYS.map((way) => {
          const Icon = icons[way.id]
          return (
            <li key={way.id} className="account-card earn-card" data-earn={way.id}>
              <span className="earn-icon" aria-hidden="true">
                <Icon className="size-5" />
              </span>
              <h3 className="text-[0.9375rem] font-semibold">{t(`ways.${way.id}.title`)}</h3>
              <p className="text-[0.8125rem] text-muted-foreground">{t(`ways.${way.id}.body`, { points: formatNumber(locale, way.points ?? 0), value: money((way.points ?? 0) * POINT_CENTS) })}</p>
              {way.id === "referral" ? (
                <a href={links[way.id]} className={buttonVariants({ variant: "outline", className: "mt-auto h-10" })}>
                  {t(`ways.${way.id}.action`)}
                </a>
              ) : (
                <IntentLink href={links[way.id] as never} className={buttonVariants({ variant: "outline", className: "mt-auto h-10" })}>
                  {t(`ways.${way.id}.action`)}
                </IntentLink>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

/**
 * One item of the catalog. "Redeem" asks once in place; the request id is made when it asks, so a double click, a second tap or a retry
 * is the same redemption (`redeemReward`), and the button can't be pressed while one is on its way. Points never go below zero: the
 * button says how many more are needed, and the book refuses it too.
 */
function RedeemCard({ item, balance, customerId, done }: { item: RedeemItem; balance: number; customerId: string; done: RewardEvent | null }) {
  const t = useTranslations("account.rewards.redeem")
  const locale = useLocale() as Locale
  const { money } = useAccountMoney()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const pending = useRef<string | null>(null)
  const short = item.points - balance
  const Icon = item.kind === "credit" ? Gift : item.kind === "transfer" ? Plane : Sparkles
  const redeem = async () => {
    if (busy || !pending.current) return
    setBusy(true)
    try {
      await myKarvanApi.redeem(customerId, item.id, pending.current)
      toast.success(t("done", { name: t(`items.${item.id}.name`, { value: money(item.valueCents) }) }))
    } catch {
      toast.error(t("failed"))
    } finally {
      pending.current = null
      setBusy(false)
      setAsking(false)
    }
  }
  return (
    <li className="account-card redeem-card" data-redeem={item.id} data-redeem-state={done ? "done" : asking ? "asking" : "idle"}>
      <div className="flex items-start justify-between gap-3">
        <span className="earn-icon" aria-hidden="true">
          <Icon className="size-5" />
        </span>
        <p className="text-end">
          <span className="block text-[1.125rem] font-semibold tabular-nums">{t("points", { points: formatNumber(locale, item.points) })}</span>
          <span className="text-xs text-muted-foreground">{t("worth", { value: money(item.valueCents) })}</span>
        </p>
      </div>
      <h3 className="text-[0.9375rem] font-semibold">{t(`items.${item.id}.name`, { value: money(item.valueCents) })}</h3>
      <p className="text-[0.8125rem] text-muted-foreground">{t(`items.${item.id}.body`)}</p>
      <div className="mt-auto grid gap-2">
        {done?.redemption ? (
          <div className="redeem-done" role="status" data-voucher="">
            <p className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-success-text">
              <CircleCheck aria-hidden="true" className="size-4" />
              {t("yours")}
            </p>
            <div className="flex items-center gap-2">
              <code dir="ltr" className="gift-code" data-voucher-code="">
                {done.redemption.code}
              </code>
              <Button type="button" variant="ghost" size="icon" className="size-10" aria-label={t("copy")} onClick={async () => (await copyText(done.redemption?.code ?? "")) && toast.success(t("copied"))}>
                <Copy aria-hidden="true" className="size-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{item.kind === "credit" ? t("creditWhere") : t("voucherWhere")}</p>
          </div>
        ) : asking ? (
          <div className="grid gap-2" role="group" aria-label={t("ask", { points: formatNumber(locale, item.points) })}>
            <p className="text-[0.8125rem]">{t("ask", { points: formatNumber(locale, item.points) })}</p>
            <div className="flex gap-2">
              <Button type="button" className="h-10 flex-1" disabled={busy} aria-busy={busy || undefined} onClick={() => void redeem()} data-redeem-yes="">
                {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : null}
                {t("yes")}
              </Button>
              <Button type="button" variant="ghost" className="h-10" disabled={busy} onClick={() => setAsking(false)}>
                {t("no")}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            variant={short > 0 ? "outline" : "default"}
            className="h-10"
            disabled={short > 0}
            onClick={() => {
              pending.current = requestId()
              setAsking(true)
            }}
            data-redeem-open={item.id}
          >
            {short > 0 ? t("short", { points: formatNumber(locale, short) }) : t("redeem")}
          </Button>
        )}
      </div>
    </li>
  )
}

function Catalog({ rows, customerId }: { rows: AccountRows; customerId: string }) {
  const t = useTranslations("account.rewards.redeem")
  const locale = useLocale() as Locale
  const standing = rewardStanding(rows.rewards)
  // The newest redemption of each item made on this page view: its voucher stays on the card.
  const [seen] = useState(() => new Set(rows.rewards.filter((row) => row.redemption).map((row) => row.id)))
  const fresh = (id: string) => rows.rewards.find((row) => row.redemption?.itemId === id && !seen.has(row.id)) ?? null
  return (
    <Section id="redeem" title={t("title")} lead={t("lead", { points: formatNumber(locale, standing.balance) })} data-catalog={REDEEM_CATALOG.length}>
      <ul className="redeem-grid">
        {REDEEM_CATALOG.map((item) => (
          <RedeemCard key={item.id} item={item} balance={standing.balance} customerId={customerId} done={fresh(item.id)} />
        ))}
      </ul>
    </Section>
  )
}

function History({ rows }: { rows: AccountRows }) {
  const t = useTranslations("account.rewards.history")
  const locale = useLocale() as Locale
  const list = [...rows.rewards].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
  return (
    <section className="account-card grid grid-cols-1 content-start gap-3" aria-labelledby="points-history" data-points-history={list.length}>
      <h2 id="points-history" className="type-h4">
        {t("title")}
      </h2>
      {list.length === 0 ? (
        <p className="text-[0.8125rem] text-muted-foreground" data-empty="points">
          {t("none")}
        </p>
      ) : (
        <ol className="grid grid-cols-1">
          {list.map((row) => (
            <li key={row.id} className="flex items-center gap-3 border-b border-border py-2.5 last:border-b-0" data-reward-row={row.kind}>
              <span className={cn("points-dot", row.points < 0 && "points-dot-spent")} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.875rem]">{row.label[locale]}</span>
                <span className="block text-xs text-muted-foreground">
                  {formatDay(locale, row.createdAt)}
                  {row.bookingId ? (
                    <>
                      {" "}
                      <bdi dir="ltr">{row.bookingId}</bdi>
                    </>
                  ) : null}
                </span>
              </span>
              <span className={cn("text-[0.9375rem] font-semibold tabular-nums", row.points > 0 ? "text-success-text" : "text-muted-foreground")} dir="ltr">
                {row.points > 0 ? "+" : "−"}
                {formatNumber(locale, Math.abs(row.points))}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function Referral({ rows, customerId }: { rows: AccountRows; customerId: string }) {
  const t = useTranslations("account.rewards.referral")
  const locale = useLocale() as Locale
  const { currency } = useAccountMoney()
  // A headline figure in whole units, as P6a's referral card says it: "$100", not "$100.00".
  const money = (cents: number) => formatMoney(locale, cents, { currency })
  const code = referralCode(customerId)
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin))
  const link = `${origin}${locale === "fa" ? "/fa" : ""}/register?ref=${code}`
  const earned = rows.rewards.filter((row) => row.kind === "referral").reduce((sum, row) => sum + row.points, 0)
  const friends = [...rows.referrals].sort((a, b) => b.invitedAt.localeCompare(a.invitedAt))
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function"
  return (
    <section id="referral" className="account-card referral-hub" aria-labelledby="referral-title" data-referral="">
      <div className="grid grid-cols-1 content-start gap-3">
        <p className="type-overline text-primary-text">{t("overline")}</p>
        <h2 id="referral-title" className="type-h3">
          {t("title", { give: money(REFERRAL_FRIEND_CENTS), get: money(REFERRAL_FRIEND_CENTS) })}
        </h2>
        <p className="text-[0.875rem] text-muted-foreground">{t("body", { give: money(REFERRAL_FRIEND_CENTS), points: formatNumber(locale, REFERRAL_POINTS) })}</p>
        <label htmlFor="referral-link" className="text-sm font-medium">
          {t("linkLabel")}
        </label>
        <div className="flex flex-wrap gap-2">
          <input id="referral-link" readOnly value={link} dir="ltr" className="account-input min-w-0 basis-full font-mono text-[0.8125rem] sm:basis-0 sm:flex-1" onFocus={(event) => event.currentTarget.select()} data-referral-link="" />
          <Button
            type="button"
            className="h-11"
            onClick={async () => {
              if (await copyText(link)) toast.success(t("copied"))
              else toast.error(t("copyFailed"))
            }}
            data-referral-copy=""
          >
            <Copy aria-hidden="true" className="size-4" />
            {t("copy")}
          </Button>
          {canShare ? (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => void navigator.share({ title: t("shareTitle"), text: t("shareText", { give: money(REFERRAL_FRIEND_CENTS) }), url: link }).catch(() => undefined)}
              data-referral-share=""
            >
              <Share2 aria-hidden="true" className="size-4" />
              {t("share")}
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">{t("terms", { points: formatNumber(locale, REFERRAL_POINTS) })}</p>
        <p className="text-xs text-muted-foreground">{t("demo")}</p>
      </div>
      <div className="referral-qr">
        <Qr value={link || "https://karvan.example"} label={t("qrLabel")} size={144} />
        <p className="text-center text-xs text-muted-foreground">{t("qrHint")}</p>
      </div>
      <div className="referral-friends">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="type-h4">{t("friends")}</h3>
          <p className="text-[0.8125rem] text-muted-foreground" data-referral-earned={earned}>
            {t("earned", { points: formatNumber(locale, earned) })}
          </p>
        </div>
        {friends.length === 0 ? (
          <p className="text-[0.8125rem] text-muted-foreground" data-empty="friends">
            {t("noFriends")}
          </p>
        ) : (
          <ul className="grid grid-cols-1">
            {friends.map((friend) => (
              <li key={friend.id} className="flex items-center gap-3 border-b border-border py-2.5 last:border-b-0" data-friend={friend.status}>
                <span className="friend-initial" aria-hidden="true">
                  {friend.friendName[locale].slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.875rem] font-medium">{friend.friendName[locale]}</span>
                  <span className="block text-xs text-muted-foreground">{t("invited", { date: formatDay(locale, friend.invitedAt) })}</span>
                </span>
                <span className={cn("account-chip", friend.status === "travelled" ? "bg-success-soft text-success-text" : friend.status === "invited" ? "bg-muted text-muted-foreground" : "bg-lapis-soft text-lapis-text")}>{t(`status.${friend.status}`)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function OwnedGiftCards({ rows }: { rows: AccountRows }) {
  const t = useTranslations("account.rewards.gifts")
  const { money } = useAccountMoney()
  const email = rows.customer?.email.trim().toLowerCase() ?? ""
  const held = rows.giftCards.filter((card) => card.recipientEmail.trim().toLowerCase() === email)
  const left = (id: string, initial: number) => Math.max(0, initial - rows.payments.filter((payment) => payment.giftCardId === id && payment.status === "succeeded").reduce((sum, payment) => sum + payment.amountCents, 0))
  return (
    <section className="account-card grid grid-cols-1 content-start gap-3" aria-labelledby="owned-gifts" data-owned-gifts={held.length}>
      <h2 id="owned-gifts" className="type-h4 flex items-center gap-2">
        <Ticket aria-hidden="true" className="size-4 text-primary-text" />
        {t("title")}
      </h2>
      {held.length === 0 ? (
        <p className="text-[0.8125rem] text-muted-foreground" data-empty="owned-gifts">
          {t("none")}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-1">
          {held.map((card) => (
            <li key={card.id} className="flex items-center justify-between gap-3 py-1.5">
              <code dir="ltr" className="font-mono text-[0.8125rem]">
                {card.code}
              </code>
              <span className="text-[0.875rem] font-semibold tabular-nums">{money(left(card.id, card.initialCents))}</span>
            </li>
          ))}
        </ul>
      )}
      <IntentLink href={"/account/payments#gifts-title" as never} className={buttonVariants({ variant: "outline", className: "mt-auto h-10" })}>
        {t("all")}
      </IntentLink>
    </section>
  )
}

function Rewards({ rows, customerId }: { rows: AccountRows; customerId: string }) {
  const t = useTranslations("account.rewards")
  const standing = rewardStanding(rows.rewards)
  return (
    <div className="account-page" data-rewards-page="">
      <AccountPageHead title={t("title")} lead={t("lead")} />
      <TierHero rows={rows} />
      <Catalog rows={rows} customerId={customerId} />
      <Earn />
      <Referral rows={rows} customerId={customerId} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <History rows={rows} />
        <OwnedGiftCards rows={rows} />
      </div>
      <Benefits current={standing.tier.id} />
    </div>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-16 w-full max-w-lg" />
      <Bone className="h-64 w-full" />
      <div className="redeem-grid">
        {[0, 1, 2].map((key) => (
          <Bone key={key} className="h-56 w-full" />
        ))}
      </div>
    </div>
  )
}

/** §9.6, row 41: the tier, what points buy, how they're earned, the referral, the history and the gift cards. */
export function RewardsPage() {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <Rewards rows={rows} customerId={customerId} />}</AccountGate>
}
