import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Icon, type IconName } from "@/components/marketly/ui/Icon";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  sub: string;
  href: string;
  /** A round portrait … */
  avatar?: string;
  /** … or an icon in a dark disc. */
  icon?: IconName;
  className?: string;
};

/** The dark floating pill of the hero: a 44px portrait or a 40px icon disc, a 20px title with a chevron, a line under. */
export function FloatingPill({ title, sub, href, avatar, icon, className }: Props) {
  return (
    <Link
      href={href}
      className={cn("pill-dark group inline-flex h-20 w-[320px] max-w-full items-center gap-3 ps-4 pe-6 no-underline focus-ring-light", className)}
    >
      {avatar ? (
        <Image src={avatar} alt="" width={44} height={44} className="size-11 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-cold-gray-800 text-white">
          <Icon name={icon ?? "features"} size={20} strokeWidth={1.75} />
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className="flex items-center text-card-h text-white">
          <span className="truncate">{title}</span>
          <ChevronRight aria-hidden className="ms-1 size-4 shrink-0 transition-transform duration-150 ease-soft group-hover:translate-x-1" strokeWidth={2.5} />
        </span>
        <span className="truncate text-meta text-on-dark-secondary">{sub}</span>
      </span>
    </Link>
  );
}
