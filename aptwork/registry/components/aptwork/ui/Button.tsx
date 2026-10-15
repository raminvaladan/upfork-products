import { ArrowRight } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/aptwork/cn";

type Props = {
  children: ReactNode;
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  variant?: "primary" | "secondary" | "tertiary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  /** Slide the label left and fade an arrow in on hover. */
  arrow?: boolean;
  className?: string;
  type?: "button" | "submit";
};

/** The platform's pill buttons: fire, electric, translucent and outline. */
export function Button({ children, href, onClick, variant = "secondary", size = "md", arrow, className, type = "button" }: Props) {
  const cls = cn(
    "btn",
    variant !== "ghost" && `btn-${variant}`,
    size === "sm" && "btn-sm",
    size === "lg" && "btn-lg",
    arrow && "btn-anim-icon",
    className,
  );
  const body = arrow ? (
    <>
      <span className="btn-label">{children}</span>
      <span className="btn-icon" aria-hidden>
        <ArrowRight size={16} />
      </span>
    </>
  ) : (
    children
  );
  if (href) {
    return (
      <a href={href} onClick={onClick} className={cls}>
        {body}
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} className={cls}>
      {body}
    </button>
  );
}
