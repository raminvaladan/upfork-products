"use client"

import { useTranslations } from "next-intl"
import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

/** "Ask a question" (§8.3). The question goes into the visitor's overlay and shows on the page straight away, as waiting. There's no inbox behind the demo, and it says so. */
export function AskQuestion({
  open,
  onOpenChange,
  tourId,
  title,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tourId: string
  title: string
}) {
  const t = useTranslations("toursPanels.ask")
  const [name, setName] = useState("")
  const [question, setQuestion] = useState("")
  const [errors, setErrors] = useState<{ name?: boolean; question?: boolean }>({})
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle")
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found = { name: !name.trim(), question: question.trim().length < 5 }
    setErrors(found)
    if (found.name || found.question) return
    setState("sending")
    try {
      const { toursApi } = await import("@/lib/api/catalog")
      await toursApi.askQuestion({ tourId, name: name.trim(), question: question.trim() })
      setName("")
      setQuestion("")
      setState("idle")
      onOpenChange(false)
    } catch {
      setState("failed")
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-ask-dialog="">
        <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("body", { title })}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ask-name">{t("name")}</Label>
            <Input
              id="ask-name"
              autoComplete="name"
              placeholder={t("namePlaceholder")}
              value={name}
              aria-invalid={errors.name}
              aria-describedby={errors.name ? "ask-name-error" : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            {errors.name ? (
              <p id="ask-name-error" role="alert" className="text-[0.8125rem] text-destructive-text">
                {t("nameError")}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ask-question">{t("question")}</Label>
            <Textarea
              id="ask-question"
              rows={4}
              placeholder={t("questionPlaceholder")}
              value={question}
              aria-invalid={errors.question}
              aria-describedby={errors.question ? "ask-question-error" : undefined}
              onChange={(event) => setQuestion(event.target.value)}
            />
            {errors.question ? (
              <p id="ask-question-error" role="alert" className="text-[0.8125rem] text-destructive-text">
                {t("questionError")}
              </p>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">{t("note")}</p>
          {state === "failed" ? (
            <p role="alert" className="text-[0.8125rem] text-destructive-text">
              {t("failed")}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={state === "sending"} data-ask-submit="">
              {state === "sending" ? t("sending") : t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
