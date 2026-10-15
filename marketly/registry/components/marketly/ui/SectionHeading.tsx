import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Logo } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";
import { SymbolLogo } from "./SymbolLogo";

type Props = {
  as?: "h1" | "h2" | "h3";
  /** `category` is the 36px heading ("US stocks"); `section` the 28px one ("Market summary"). */
  size?: "category" | "section";
  href?: string;
  icon?: Logo;
  children: React.ReactNode;
  className?: string;
  /** Something aligned to the end of the heading row (a tab list, a code icon). */
  aside?: React.ReactNode;
};

/** A section title with the trailing chevron glyph, the whole thing a link; the chevron nudges on hover. */
export function SectionHeading({ as: Tag = "h2", size = "section", href, icon, children, className, aside }: Props) {
  const text = (
    <>
      {icon && <SymbolLogo logo={icon} name="" size={36} className="me-2 align-middle" />}
      <span className="min-w-0">{children}</span>
      {href && (
        <ChevronRight
          aria-hidden
          className={cn("ms-0.5 inline-block shrink-0 transition-transform duration-150 ease-soft group-hover:translate-x-0.5", size === "category" ? "size-7" : "size-[22px]")}
          strokeWidth={2.75}
        />
      )}
    </>
  );
  const heading = (
    <Tag className={cn("flex items-center text-fg-primary text-balance", size === "category" ? "text-h2 lg:text-h1" : "text-h2", className)}>
      {href ? (
        <Link href={href} className="group inline-flex max-w-full items-center rounded-badge text-current no-underline">
          {text}
        </Link>
      ) : (
        <span className="inline-flex max-w-full items-center">{text}</span>
      )}
    </Tag>
  );
  if (!aside) return heading;
  return (
    <div className="flex items-center justify-between gap-4">
      {heading}
      {aside}
    </div>
  );
}
