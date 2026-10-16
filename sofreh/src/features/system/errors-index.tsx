"use client";

import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Forbidden } from "@/components/domain/can";
import { Ready } from "@/components/domain/ready";
import { Illustration, type IllustrationName } from "@/components/media/illustration";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { ServerErrorView } from "./system-pages";

const PAGES: { key: string; code: string; illustration: IllustrationName; href: string; external?: boolean }[] = [
  { key: "notFound", code: "404", illustration: "empty-plate", href: "/this-dish-is-not-on-the-menu", external: true },
  { key: "serverError", code: "500", illustration: "stove", href: "/errors/500" },
  { key: "forbidden", code: "403", illustration: "padlock", href: "/errors/403" },
  { key: "segmentError", code: "Try again", illustration: "stove", href: "/errors/crash" },
  { key: "maintenance", code: "503", illustration: "closed-sign", href: "/maintenance", external: true },
  { key: "offline", code: "PWA", illustration: "unplugged", href: "/offline", external: true },
  { key: "comingSoon", code: "Soon", illustration: "calendar-bell", href: "/coming-soon", external: true },
];

/** Every error and system page in one place, each opening the real thing. */
export function ErrorsIndex() {
  const t = useTranslations("system");
  return (
    <>
      <PageHeader title={t("index.title")} description={t("index.description")} />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {PAGES.map((p) => (
          <li key={p.key} className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs">
            <div className="relative grid place-items-center bg-[radial-gradient(70%_80%_at_50%_30%,color-mix(in_oklab,var(--primary)_12%,transparent),transparent)] py-6">
              <Illustration name={p.illustration} size={120} />
              <span className="absolute end-3 top-3 rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">{p.code}</span>
            </div>
            <div className="flex flex-1 flex-col border-t p-4">
              <p className="font-semibold">{t(`${p.key}.title` as "notFound.title")}</p>
              <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted-foreground">{t(`index.uses.${p.key}` as "index.uses.notFound")}</p>
              <Button variant="outline" size="sm" asChild className="mt-3 self-start">
                <Link href={p.href} target={p.external ? "_blank" : undefined}>
                  {t("index.open")}
                  {p.external ? <ExternalLink /> : null}
                </Link>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

const noop = () => () => {};

/** Throws once it's in the browser — not while the page is prerendered, which would fail the build. */
function Crash() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  if (inBrowser) throw new Error("Demo: this page failed on purpose to show the segment error boundary.");
  return <Skeleton className="h-[32rem] w-full" />;
}

export function ErrorPreview({ kind }: { kind: "403" | "500" | "crash" }) {
  const t = useTranslations("system.index");
  if (kind === "crash") return <Crash />;
  return (
    <Ready fallback={<Skeleton className="h-[32rem] w-full" />}>
      <p className="mb-3 text-sm text-muted-foreground">
        <Link href="/errors" className="underline-offset-4 hover:underline">
          {t("title")}
        </Link>{" "}
        · {t(kind === "403" ? "preview403" : "preview500")}
      </p>
      {kind === "403" ? (
        <div className="rounded-2xl border bg-card">
          <Forbidden resource="invoices" action="view" asRole="role-waiter" />
        </div>
      ) : (
        <ServerErrorView inline />
      )}
    </Ready>
  );
}
