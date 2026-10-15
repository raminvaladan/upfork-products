import Link from "next/link";
import { ChevronDown, Globe, ShieldCheck } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/marketly/ui/accordion";
import { BrandIcon, brandTitles } from "@/components/marketly/ui/BrandIcon";
import { footer as copy } from "@/lib/marketly/data/copy";
import { footerColumns, socials, type FooterGroup } from "@/lib/marketly/data/nav";
import { cn } from "@/lib/utils";
import { FooterTagline } from "./FooterTagline";
import { Logo } from "./Logo";
import { RocketIllustration } from "./RocketIllustration";

/** The site footer: brand column, four link columns (accordions on phones), the launch illustration and the tagline. */
export function Footer() {
  const allGroups = footerColumns.flat();
  return (
    <footer className="relative overflow-hidden border-t border-border-subtle bg-page">
      <RocketIllustration className="pointer-events-none absolute bottom-[140px] -end-[7.5%] z-0 hidden h-[715px] w-[980px] lg:block" />
      <div className="page-gutter relative z-[1] pt-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,402px)_repeat(4,1fr)] lg:gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Logo height={28} />
              <span className="inline-flex h-6 items-center gap-1 rounded-badge bg-link-soft px-2 text-legal font-semibold uppercase tracking-wide text-link">
                <ShieldCheck aria-hidden className="size-3.5" strokeWidth={2.25} />
                {copy.madeBy}
              </span>
            </div>
            <ul className="mt-6 flex items-center gap-4" aria-label="Social networks">
              {socials.map((s) => (
                <li key={s}>
                  <a href="#" aria-label={brandTitles[s]} className="inline-flex size-6 items-center justify-center rounded-badge text-fg-primary transition-colors hover:text-link">
                    <BrandIcon name={s} size={22} />
                  </a>
                </li>
              ))}
            </ul>
            <button type="button" className="mt-5 inline-flex h-8 items-center gap-1.5 rounded-chip border border-border-hover px-2.5 text-meta text-fg-primary transition-colors hover:bg-chip">
              <Globe aria-hidden className="size-4" strokeWidth={1.75} />
              {copy.language}
              <ChevronDown aria-hidden className="size-3.5" strokeWidth={2} />
            </button>
            <div className="mt-7 flex max-w-[330px] flex-col gap-3 text-legal text-fg-secondary">
              {copy.legal.map((line, i) => (
                <p key={i}>
                  {line.text}
                  {"link" in line && line.link && (
                    <>
                      <a href={line.link.href} className="text-link underline underline-offset-2 hover:text-link-hover">{line.link.label}</a>
                      {line.after}
                    </>
                  )}
                </p>
              ))}
            </div>
          </div>

          {footerColumns.map((column, i) => (
            <div key={i} className="hidden lg:block">
              {column.map((group, j) => (
                <LinkGroup key={group.label} group={group} first={j === 0} />
              ))}
            </div>
          ))}

          <Accordion className="lg:hidden" multiple>
            {allGroups.map((group) => (
              <AccordionItem key={group.label} value={group.label} className="border-border-divider">
                <AccordionTrigger className="h-12 items-center rounded-none px-0 text-label uppercase text-fg-secondary hover:no-underline">
                  {group.label}
                </AccordionTrigger>
                <AccordionContent className="pb-3">
                  <Links group={group} />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
        <FooterTagline className="mt-16 pb-6" />
      </div>
    </footer>
  );
}

function LinkGroup({ group, first }: { group: FooterGroup; first: boolean }) {
  return (
    <div>
      <h3 className={cn("mb-2 text-label uppercase text-fg-secondary", first ? "mt-0" : "mt-6")}>{group.label}</h3>
      <Links group={group} />
    </div>
  );
}

function Links({ group }: { group: FooterGroup }) {
  return (
    <ul className="flex flex-col gap-1">
      {group.links.map((link) => (
        <li key={link.label} className="leading-[18px]">
          <Link href={link.href} className="-ms-2 inline-block rounded-badge px-2 py-px text-meta leading-[18px] text-fg-primary no-underline transition-colors hover:bg-chip">
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
