import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  className?: string;
  /** Makes the card a link; its border darkens on hover. */
  href?: string;
  title?: string;
  as?: "div" | "article" | "section" | "li";
};

/** The white card: hairline border, 16px radius, 16px padding, no shadow. */
export function Card({ children, className, href, title, as: Tag = "div" }: Props) {
  if (href) {
    return (
      <Link href={href} className={cn("card card-hover block text-fg-primary no-underline", className)}>
        {children}
      </Link>
    );
  }
  return (
    <Tag className={cn("card", className)}>
      {title && <h3 className="mb-4 text-body font-semibold text-fg-primary">{title}</h3>}
      {children}
    </Tag>
  );
}
