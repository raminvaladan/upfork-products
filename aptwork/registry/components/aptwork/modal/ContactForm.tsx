"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { RollButton } from "@/components/aptwork/ui/RollButton";
import { contact } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";

type Country = { code: string; dial: string; name: string };

const COUNTRIES: Country[] = [
  { code: "US", dial: "+1", name: "United States" },
  { code: "GB", dial: "+44", name: "United Kingdom" },
  { code: "DE", dial: "+49", name: "Germany" },
  { code: "FR", dial: "+33", name: "France" },
  { code: "NL", dial: "+31", name: "Netherlands" },
  { code: "CA", dial: "+1", name: "Canada" },
  { code: "AU", dial: "+61", name: "Australia" },
  { code: "IN", dial: "+91", name: "India" },
  { code: "AE", dial: "+971", name: "United Arab Emirates" },
  { code: "SG", dial: "+65", name: "Singapore" },
];

type Field = (typeof contact.fields)[number];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The sales form. It validates on submit (one message per field, cleared as you type) and then calls
 * `onSubmit`; wire that to your CRM or email API. Out of the box it only shows the demo notice.
 */
export function ContactForm({ onSubmit = async () => {} }: { onSubmit?: (data: Record<string, string>) => Promise<void> }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const timer = useRef<number | null>(null);
  const uid = useId();

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const set = (name: string, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    contact.fields.forEach((f) => {
      const v = (values[f.name] ?? "").trim();
      const bare = f.label.replace("*", "");
      const required = "requiredMessage" in f ? f.requiredMessage : `${bare} is required.`;
      if (f.required && (!v || (f.type === "phone" && v.replace(/\D/g, "").length === 0))) next[f.name] = required;
      else if (f.type === "email" && !EMAIL.test(v)) next[f.name] = "Invalid email address.";
      else if (f.type === "phone" && v.replace(/\D/g, "").length < 7) next[f.name] = "Invalid phone number.";
    });
    setErrors(next);
    return Object.values(next).every((m) => !m);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || !validate()) return;
    setLoading(true);
    try {
      await onSubmit(values);
      setStatus("ok");
      setValues({});
    } catch {
      setStatus("error");
    } finally {
      setLoading(false);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setStatus("idle"), 7000);
    }
  };

  return (
    <form ref={formRef} onSubmit={submit} autoComplete="off" noValidate className="space-y-[1.1vw] max-lg:space-y-4">
      {contact.fields.map((f: Field) => {
        const id = `${uid}-${f.name}`;
        const err = errors[f.name];
        if (f.type === "phone") {
          return (
            <div key={f.name}>
              <PhoneInput id={id} label={f.label} value={values[f.name] ?? ""} onChange={(v) => set(f.name, v)} invalid={!!err} describedBy={err ? `${id}-err` : undefined} />
              {err && (
                <p id={`${id}-err`} className="mt-1 ml-5 text-ap-xs text-[#ff8a8a]">
                  {err}
                </p>
              )}
            </div>
          );
        }
        return (
          <div key={f.name}>
            <label htmlFor={id} className="sr-only">
              {f.label}
            </label>
            <input
              id={id}
              name={f.name}
              type={f.type}
              autoComplete={"autoComplete" in f ? f.autoComplete : "off"}
              placeholder={f.label}
              value={values[f.name] ?? ""}
              onChange={(e) => set(f.name, e.target.value)}
              aria-invalid={!!err}
              aria-describedby={err ? `${id}-err` : undefined}
              className={cn(
                "h-14 w-full rounded-full border bg-white/[0.08] pr-4 pl-5 text-[15px] text-white outline-none transition-colors placeholder:text-white/45 focus:border-fire-500",
                err ? "border-[#ff6b6b]" : "border-white/15",
              )}
            />
            {err && (
              <p id={`${id}-err`} className="mt-1 ml-5 text-ap-xs text-[#ff8a8a]">
                {err}
              </p>
            )}
          </div>
        );
      })}

      <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      <div className="flex flex-wrap items-center gap-4 pt-[0.8vw] max-lg:pt-2">
        <RollButton
          size="lg"
          disabled={loading}
          onClick={(e) => {
            e.preventDefault();
            if (!loading) formRef.current?.requestSubmit();
          }}
        >
          {loading ? contact.sending : contact.submit}
        </RollButton>
        <p role="status" className={cn("text-ap-sm transition-opacity", status === "idle" ? "opacity-0" : "opacity-100", status === "error" ? "text-[#ff8a8a]" : "text-success")}>
          {status === "ok" ? contact.success : status === "error" ? contact.error : ""}
        </p>
      </div>
    </form>
  );
}

function PhoneInput({
  id,
  label,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid: boolean;
  describedBy?: string;
}) {
  const [country, setCountry] = useState<Country>(COUNTRIES.find((c) => c.code === contact.defaultCountry) ?? COUNTRIES[0]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  // the stored value is "<dial> <number>"; the input shows only the number
  const number = value.startsWith(country.dial) ? value.slice(country.dial.length).trimStart() : value;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), setOpen(false));
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const emit = (c: Country, n: string) => onChange(n ? `${c.dial} ${n}` : "");

  return (
    <div ref={boxRef} className="relative">
      <div className={cn("flex h-14 items-center rounded-full border bg-white/[0.08] transition-colors focus-within:border-fire-500", invalid ? "border-[#ff6b6b]" : "border-white/15")}>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Country code, ${country.name} ${country.dial}`}
          onClick={() => setOpen((v) => !v)}
          className="flex h-full cursor-pointer items-center gap-1.5 pr-2 pl-5 text-[15px] text-white/85 hover:text-white"
        >
          <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-code text-[11px] tracking-wide">{country.code}</span>
          <span>{country.dial}</span>
          <ChevronDown size={13} className={cn("transition-transform duration-200", open && "rotate-180")} />
        </button>
        <span className="h-6 w-px shrink-0 bg-white/15" />
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <input
          id={id}
          type="tel"
          autoComplete="tel"
          placeholder={label}
          value={number}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onChange={(e) => emit(country, e.target.value.replace(/[^\d\s\-()]/g, ""))}
          className="h-full min-w-0 flex-1 rounded-r-full bg-transparent pr-5 pl-4 text-[15px] text-white outline-none placeholder:text-white/45"
        />
      </div>
      {open && (
        <ul
          role="listbox"
          aria-label="Country"
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="thin-scroll absolute top-full left-0 z-50 mt-2 max-h-56 min-w-60 overflow-y-auto rounded-2xl border border-white/12 bg-navy-800/95 py-1.5 shadow-[0_24px_60px_-20px_#000] backdrop-blur-xl"
        >
          {COUNTRIES.map((c) => (
            <li key={c.code} role="option" aria-selected={c.code === country.code}>
              <button
                type="button"
                onClick={() => {
                  setCountry(c);
                  setOpen(false);
                  emit(c, number);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 px-4 py-2 text-left text-ap-sm transition-colors hover:bg-white/[0.06]",
                  c.code === country.code ? "text-fire-300" : "text-white/85",
                )}
              >
                <span className="w-7 shrink-0 font-code text-[11px] text-white/50">{c.code}</span>
                <span className="truncate">{c.name}</span>
                <span className="ml-auto font-code text-ap-xs text-white/45">{c.dial}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
