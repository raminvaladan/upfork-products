"use client"

import { Check } from "lucide-react"
import { useTranslations } from "next-intl"
import { useRef, useState, type ReactNode } from "react"
import type { FieldErrors, FieldPath, FieldValues, UseFormReturn } from "react-hook-form"

import { ArrowPrev, ChevronNext } from "@/components/icons/directional"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type WizardStep<T extends FieldValues> = { id: string; title: string; description?: string; fields: readonly FieldPath<T>[]; render: () => ReactNode }

/**
 * A stepper (P7a's form kit; P7b's booking wizard and P7c's tour builder are built on it). Next checks only this step's fields and moves focus
 * to the first that needs fixing; a step already passed can be reopened from the list; the last step's button is the form's submit, one
 * press (BUILD-RULES: no form that needs two clicks).
 */
export function Wizard<T extends FieldValues>({
  form,
  steps,
  onSubmit,
  submitLabel,
  aside,
  step: controlled,
  onStep,
  open = false,
  onInvalid,
  foot,
}: {
  form: UseFormReturn<T>
  steps: readonly WizardStep<T>[]
  onSubmit: (values: T) => void | Promise<void>
  submitLabel: string
  aside?: ReactNode
  /** The step on screen, when the page holds it (P7c's builder: the checklist opens a step). */
  step?: number
  onStep?: (index: number) => void
  /** Every step reachable from the start (an edit: the tour is whole already). */
  open?: boolean
  /** The submit found problems on other steps: the page says where (the builder opens the first). */
  onInvalid?: (errors: FieldErrors<T>) => void
  /** Under the step, beside the buttons: the saved line. */
  foot?: ReactNode
}) {
  const t = useTranslations("admin.form.wizard")
  const [own, setOwn] = useState(0)
  const at = controlled ?? own
  const [reached, setReached] = useState(open ? steps.length - 1 : 0)
  const body = useRef<HTMLDivElement>(null)
  const step = steps[at] as WizardStep<T>
  const last = at === steps.length - 1
  const go = (index: number) => {
    if (onStep) onStep(index)
    else setOwn(index)
    setReached((value) => Math.max(value, index))
    requestAnimationFrame(() => body.current?.querySelector<HTMLElement>("h3")?.focus())
  }
  const next = async () => {
    const ok = await form.trigger(step.fields as FieldPath<T>[], { shouldFocus: true })
    if (ok) go(at + 1)
    else
      // A field drawn through a Controller without its ref can't be focused by the form: Continue kept focus at the foot with every
      // problem above it, out of view (LESSONS P7c.10). Once the errors are drawn, the first field marked invalid takes it, centred.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (document.activeElement?.getAttribute("aria-invalid") === "true") return
          const first = body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
          if (!first) return
          first.focus({ preventScroll: true })
          first.scrollIntoView({ block: "center" })
        }),
      )
  }
  return (
    <form
      className="kit-wizard"
      noValidate
      onSubmit={form.handleSubmit(
        async (values) => {
          await onSubmit(values)
        },
        (errors) => onInvalid?.(errors),
      )}
      data-wizard=""
    >
      <ol className="kit-steps" aria-label={t("steps")}>
        {steps.map((item, index) => {
          const done = index < at
          const current = index === at
          return (
            <li key={item.id} className={cn("kit-step", done && "is-done", current && "is-current")} data-wizard-step={item.id}>
              <button type="button" className="kit-step-button" disabled={index > Math.max(reached, at)} aria-current={current ? "step" : undefined} onClick={() => go(index)}>
                <span className="kit-step-mark" aria-hidden="true">
                  {done ? <Check className="size-3.5" /> : index + 1}
                </span>
                <span className="min-w-0 truncate">{item.title}</span>
                <span className="sr-only">{done ? t("done") : current ? t("current") : t("todo")}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="kit-wizard-main">
        <div ref={body} className="kit-wizard-body">
          <h3 tabIndex={-1} className="kit-wizard-title outline-hidden">
            {t("stepOf", { step: at + 1, count: steps.length })}
            <span className="block text-lg font-semibold text-foreground">{step.title}</span>
          </h3>
          {step.description ? <p className="text-[0.8125rem] text-muted-foreground">{step.description}</p> : null}
          <div className="kit-wizard-fields">{step.render()}</div>
          {foot}
          <div className="kit-wizard-nav">
            {at > 0 ? (
              <Button type="button" variant="ghost" onClick={() => go(at - 1)} data-wizard-back="">
                <ArrowPrev aria-hidden="true" className="size-4" />
                {t("back")}
              </Button>
            ) : (
              <span />
            )}
            {/* Two buttons with their own keys, never one that changes its type: the step's check resolves in microtasks, React re-renders
                before the click's default action runs, and a reused node that has just become type="submit" submitted the form from the step
                before the last (LESSONS P7b.5). Continue also cancels its own default. */}
            {last ? (
              <Button key="submit" type="submit" disabled={form.formState.isSubmitting} data-wizard-submit="">
                {submitLabel}
              </Button>
            ) : (
              <Button
                key="next"
                type="button"
                onClick={(event) => {
                  event.preventDefault()
                  void next()
                }}
                data-wizard-next=""
              >
                {t("next")}
                <ChevronNext aria-hidden="true" className="size-4" />
              </Button>
            )}
          </div>
        </div>
        {aside ? <aside className="kit-wizard-aside">{aside}</aside> : null}
      </div>
    </form>
  )
}
