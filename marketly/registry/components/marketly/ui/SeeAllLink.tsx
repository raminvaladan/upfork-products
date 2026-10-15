import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** "See all major indices ›": 16px semibold blue with a 16px chevron, darker on hover. Wraps on narrow screens. */
export function SeeAllLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex max-w-full items-center gap-1 rounded-badge text-body font-semibold text-link no-underline transition-colors duration-150 hover:text-link-hover", className)}
    >
      <span className="min-w-0">{children}</span>
      <ChevronRight aria-hidden className="size-4 shrink-0 transition-transform duration-150 ease-soft group-hover:translate-x-0.5" strokeWidth={2.5} />
    </Link>
  );
}
