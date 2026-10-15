"use client";

import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Mail, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { useFormat } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { AuthTitle, StrengthMeter, strength } from "./auth-shell";

/** The code the demo "sends". */
export const DEMO_CODE = "246810";
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

function Back({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4 rtl:-scale-x-100" />
      {label}
    </Link>
  );
}

export function ForgotForm() {
  const t = useTranslations("auth.forgot");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = /^\S+@\S+\.\S+$/.test(email.trim());
  return (
    <>
      <AuthTitle title={t("title")} body={t("body")}>
        <Back href="/login" label={t("back")} />
      </AuthTitle>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid) return;
          setBusy(true);
          await wait(600);
          router.push(`/verify?email=${encodeURIComponent(email.trim())}`);
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="fg-email">{t("email")}</Label>
          <Input id="fg-email" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
        </div>
        <Button type="submit" className="h-11 w-full" disabled={!valid || busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Mail />}
          {t("send")}
        </Button>
      </form>
    </>
  );
}

export function VerifyForm({ email }: { email?: string }) {
  const t = useTranslations("auth.verify");
  const fmt = useFormat();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [left, setLeft] = useState(30);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left]);
  const check = async (v: string) => {
    setCode(v);
    setError(false);
    if (v.length < 6) return;
    setBusy(true);
    await wait(500);
    setBusy(false);
    if (v === DEMO_CODE) router.push(`/reset-password?email=${encodeURIComponent(email ?? "")}`);
    else setError(true);
  };
  return (
    <>
      <AuthTitle title={t("title")} body={t("body", { email: email || "sara@golnar.example" })}>
        <Back href="/forgot-password" label={t("back")} />
      </AuthTitle>
      <div className="space-y-4">
        <motion.div animate={error ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.4 }} dir="ltr" className="flex justify-center">
          <InputOTP maxLength={6} value={code} onChange={(v) => void check(v.replace(/\D/g, ""))} autoFocus aria-label={t("title")}>
            <InputOTPGroup>
              {[0, 1, 2].map((i) => (
                <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
              ))}
            </InputOTPGroup>
            <InputOTPSeparator />
            <InputOTPGroup>
              {[3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </motion.div>
        {error ? (
          <p className="text-center text-sm text-destructive-ink" role="alert">
            {t("wrong")}
          </p>
        ) : null}
        {busy ? (
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {t("checking")}
          </p>
        ) : null}
        <p className="rounded-xl bg-muted/60 px-3 py-2 text-center text-xs text-muted-foreground">{t("demo", { code: fmt.digits(DEMO_CODE) })}</p>
        <p className="text-center text-sm text-muted-foreground">
          {left > 0 ? (
            t("resendIn", { seconds: fmt.integer(left) })
          ) : (
            <button
              type="button"
              className="font-semibold text-primary-ink hover:underline"
              onClick={() => {
                setLeft(30);
                toast.success(t("resent"));
              }}
            >
              {t("resend")}
            </button>
          )}
        </p>
      </div>
    </>
  );
}

export function ResetForm() {
  const t = useTranslations("auth.reset");
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const mismatch = again.length > 0 && again !== pw;
  const ok = strength(pw) >= 3 && pw === again;
  if (done)
    return (
      <div className="text-center">
        <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="mx-auto grid size-16 place-items-center rounded-full bg-chip-success text-chip-success-foreground">
          <CheckCircle2 className="size-8" />
        </motion.span>
        <h1 className="mt-5 font-display text-3xl font-semibold rtl:font-bold">{t("doneTitle")}</h1>
        <p className="mt-2 text-muted-foreground">{t("doneBody")}</p>
        <Button asChild className="mt-6 h-11 w-full">
          <Link href="/login">{t("signIn")}</Link>
        </Button>
      </div>
    );
  return (
    <>
      <AuthTitle title={t("title")} body={t("body")} />
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ok) return;
          setBusy(true);
          await wait(700);
          setDone(true);
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="rs-pw">{t("new")}</Label>
          <div className="relative">
            <Input id="rs-pw" type={show ? "text" : "password"} dir="ltr" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className="h-11 pe-11" />
            <button type="button" onClick={() => setShow((x) => !x)} className="absolute end-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted" aria-label={t("show")}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
        <StrengthMeter value={pw} />
        <div className="space-y-1.5">
          <Label htmlFor="rs-again">{t("again")}</Label>
          <Input id="rs-again" type={show ? "text" : "password"} dir="ltr" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className="h-11" aria-invalid={mismatch} />
          {mismatch ? <p className="text-xs text-destructive-ink">{t("mismatch")}</p> : null}
        </div>
        <Button type="submit" className="h-11 w-full" disabled={!ok || busy}>
          {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
          {t("save")}
        </Button>
      </form>
    </>
  );
}
