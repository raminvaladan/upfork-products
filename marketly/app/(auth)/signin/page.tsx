import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { Sheet } from "@/components/layout/Sheet";
import { BrandIcon, type Brand } from "@/components/ui/BrandIcon";
import { SlashButton } from "@/components/ui/SlashButton";
import { pages } from "@/data/copy";

export const metadata: Metadata = { title: "Sign in" };

const oauthBrands: Record<string, Brand> = { Google: "google", Apple: "apple", Facebook: "facebook", X: "x" };
const input = "h-10 w-full rounded-chip border border-border-hover bg-elevated px-3 text-body text-fg-primary outline-none transition-[box-shadow,border-color] placeholder:text-fg-muted focus:border-link focus:ring-2 focus:ring-link/40";

/** A centered 420px card: logo, OAuth buttons, the e-mail form and the gradient sign-in button. */
export default function SignInPage() {
  const copy = pages.signin;
  return (
    <Sheet className="page-gutter mt-0 flex justify-center rounded-none pt-32 pb-16 lg:pt-40 lg:pb-24">
      <div className="w-full max-w-[420px] rounded-card border border-border-subtle bg-elevated p-8">
        <Logo height={24} />
        <h1 className="mt-6 text-h3">{copy.title}</h1>
        <div className="mt-6 flex flex-col gap-2.5">
          {copy.oauth.map((provider) => (
            <button key={provider} type="button" className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-chip border border-border-hover text-meta font-medium text-fg-primary transition-colors hover:bg-chip">
              <BrandIcon name={oauthBrands[provider]} size={18} />
              {copy.continueWith} {provider}
            </button>
          ))}
        </div>
        <div className="my-6 flex items-center gap-3 text-legal text-fg-muted" role="separator">
          <span className="h-px flex-1 bg-border-divider" />
          {copy.or}
          <span className="h-px flex-1 bg-border-divider" />
        </div>
        <form action="#" method="post" className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-meta">
            {copy.email}
            <input type="email" name="email" autoComplete="email" placeholder="you@example.com" className={input} />
          </label>
          <label className="flex flex-col gap-1.5 text-meta">
            <span className="flex justify-between">
              {copy.password}
              <Link href="#" className="text-link no-underline hover:text-link-hover">{copy.forgot}</Link>
            </span>
            <input type="password" name="password" autoComplete="current-password" placeholder="••••••••" className={input} />
          </label>
          <SlashButton type="submit" size="sm" variant="gradient" className="mt-2 w-full justify-center">
            {copy.submit}
          </SlashButton>
        </form>
        <p className="mt-6 text-center text-meta text-fg-secondary">
          <Link href="#" className="text-link no-underline hover:text-link-hover">{copy.create}</Link>
        </p>
      </div>
    </Sheet>
  );
}
