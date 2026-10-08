"use client";

import { ArrowRight, BadgeCheck } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import type { SiteConfig } from "./site-content";
import { PillRing } from "../hero/PillRing";
import { StampSeal } from "./StampSeal";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * The monthly report sign-up, on a dark feature card in both themes. Demo only: it checks the address and thanks
 * you; wire `onSubscribe` (or the form's action) to your mailing list.
 */
export function ReportSignup({ copy, seal, onSubscribe }: { copy: SiteConfig["report"]; seal: string; onSubscribe?: (email: string) => void }) {
  const [state, setState] = useState<"idle" | "invalid" | "done">("idle");
  const id = useId();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!EMAIL.test(email)) return setState("invalid");
    onSubscribe?.(email);
    setState("done");
  };

  return (
    <section aria-labelledby={`${id}-title`} className="cmd-sec cmd-report-sec">
      <div className="cmd-wrap">
        <div className="cmd-report cmd-ringed">
          <span className="cmd-report-glow" aria-hidden="true" />
          <div className="cmd-report-copy">
            <p className="cmd-kicker">{copy.kicker}</p>
            <h2 id={`${id}-title`} className="cmd-h2">
              {copy.title}
            </h2>
            <p className="cmd-lede">{copy.text}</p>
            <div aria-live="polite">
              {state === "done" ? (
                <p className="cmd-report-done">
                  <BadgeCheck size={20} aria-hidden="true" />
                  {copy.success}
                </p>
              ) : (
                <form className="cmd-report-form" onSubmit={submit} noValidate>
                  <label htmlFor={`${id}-email`} className="sr-only">
                    {copy.label}
                  </label>
                  <div className="cmd-report-field" data-invalid={state === "invalid" ? "" : undefined}>
                    <PillRing id={`${id}-ring`} radius={29.25} />
                    <input
                      id={`${id}-email`}
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder={copy.placeholder}
                      aria-invalid={state === "invalid" || undefined}
                      aria-describedby={`${id}-note`}
                      onInput={() => state === "invalid" && setState("idle")}
                    />
                    <button type="submit" className="cmd-btn cmd-btn-primary">
                      {copy.button}
                      <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  </div>
                  <p id={`${id}-note`} className="cmd-report-note">
                    {state === "invalid" ? copy.invalid : copy.note}
                  </p>
                </form>
              )}
            </div>
          </div>
          <StampSeal id={`${id}-seal`} text={seal} className="cmd-report-seal" />
        </div>
      </div>
    </section>
  );
}
