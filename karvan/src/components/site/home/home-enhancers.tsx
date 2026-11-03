"use client"

import { useTranslations } from "next-intl"
import { useEffect, useEffectEvent } from "react"

/** A pressed-state chip row, in the DOM the server wrote. */
function pressChip(row: Element, chip: Element) {
  for (const other of row.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === chip))
}

/** The review wall's chips: toggle `hidden` by destination, and let CSS columns re-flow. Runs on the server's HTML, so the reviews aren't props too. */
export function ReviewFilterEnhancer({ root }: { root: HTMLElement }) {
  useEffect(() => {
    const row = root.querySelector("[data-review-chips]")
    const wall = root.querySelector<HTMLElement>("[data-review-wall]")
    if (!row || !wall) return
    const onClick = (event: Event) => {
      const chip = (event.target as Element).closest<HTMLButtonElement>("button[data-place]")
      if (!chip) return
      pressChip(row, chip)
      const place = chip.dataset.place
      for (const item of wall.querySelectorAll<HTMLElement>("li[data-place]")) item.hidden = Boolean(place) && item.dataset.place !== place
      wall.dataset.changed = String(Number(wall.dataset.changed ?? 0) + 1)
    }
    row.addEventListener("click", onClick)
    return () => row.removeEventListener("click", onClick)
  }, [root])
  return null
}

/**
 * Whatever a Persian keyboard types has to find what the copy says: Arabic ي and ك are normal input for the same letters, the half-space is often typed as a space, and digits come in three scripts. Not a substring of a word only by accident:
 * `\b` doesn't work on Persian (docs/LESSONS.md, P2a.6), so a term of up to 3 letters must start a word, and a longer one may sit anywhere in it.
 */
const fold = (text: string) =>
  text
    .toLocaleLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ۀة]/g, "ه")
    .replace(/[أإآ]/g, "ا")
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/‌/g, " ")
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))

const LETTER = /[\p{L}\p{N}]/u

function matches(haystack: string, term: string) {
  let at = haystack.indexOf(term)
  if (term.length > 3) return at !== -1
  while (at !== -1) {
    if (at === 0 || !LETTER.test(haystack[at - 1] as string)) return true
    at = haystack.indexOf(term, at + 1)
  }
  return false
}

/** The FAQ's search and chips, on the server's `<details>`. The chosen topic and the words combine; no result shows its own panel and tells a screen reader. */
export function FaqEnhancer({ root }: { root: HTMLElement }) {
  const t = useTranslations("cards.faq")
  const announce = useEffectEvent((count: number, query: boolean) => {
    const status = root.querySelector("[data-faq-status]")
    if (status) status.textContent = !query ? "" : count === 0 ? t("none") : t("results", { count })
  })

  useEffect(() => {
    const input = root.querySelector<HTMLInputElement>("[data-faq-input]")
    const row = root.querySelector("[data-faq-chips]")
    const empty = root.querySelector<HTMLElement>("[data-faq-empty]")
    const body = root.querySelector<HTMLElement>("[data-faq-groups]")
    if (!input || !row || !empty || !body) return
    const groups = [...root.querySelectorAll<HTMLElement>("[data-faq-group]")].map((group) => ({
      group,
      topic: group.dataset.faqGroup,
      items: [...group.querySelectorAll<HTMLDetailsElement>("[data-faq-item]")].map((item) => ({ item, text: fold(item.textContent ?? "") })),
    }))
    let topic = ""

    const apply = () => {
      const terms = fold(input.value).trim().split(/\s+/).filter(Boolean)
      let total = 0
      for (const { group, topic: own, items } of groups) {
        let shown = 0
        const inTopic = !topic || own === topic
        for (const { item, text } of items) {
          const on = inTopic && terms.every((term) => matches(text, term))
          item.hidden = !on
          if (on) shown += 1
          // One answer found: open it, so a search ends in the answer rather than in another click.
          if (terms.length > 0) item.open = false
        }
        group.hidden = shown === 0
        total += shown
      }
      empty.hidden = total > 0
      body.hidden = total === 0
      if (terms.length > 0 && total === 1) {
        const only = groups.flatMap((entry) => entry.items).find(({ item }) => !item.hidden)
        if (only) only.item.open = true
      }
      announce(total, terms.length > 0 || Boolean(topic))
    }

    const onChip = (event: Event) => {
      const chip = (event.target as Element).closest<HTMLButtonElement>("button[data-topic]")
      if (!chip) return
      pressChip(row, chip)
      topic = chip.dataset.topic ?? ""
      apply()
    }
    const onEmpty = (event: Event) => {
      if (!(event.target as Element).closest("[data-faq-clear]")) return
      input.value = ""
      topic = ""
      pressChip(row, row.querySelector('button[data-topic=""]') as Element)
      apply()
      input.focus()
    }
    input.addEventListener("input", apply)
    row.addEventListener("click", onChip)
    empty.addEventListener("click", onEmpty)
    // Typed before this arrived: it still counts.
    if (input.value) apply()
    return () => {
      input.removeEventListener("input", apply)
      row.removeEventListener("click", onChip)
      empty.removeEventListener("click", onEmpty)
    }
  }, [root])
  return null
}
