import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  size?: "sm" | "lg";
  variant?: "gradient" | "light" | "dark";
  className?: string;
  type?: "button" | "submit";
  /** White focus outline, for a button on a dark surface. */
  onDark?: boolean;
};

/**
 * The signature slash button: a straight start edge and a slanted end edge. `sm` is the 40px header CTA, `lg` the
 * 56px hero one. The shape itself is CSS, in styles/globals.css (`.slash`).
 */
export function SlashButton({ children, href, onClick, size = "sm", variant = "gradient", className, type = "button", onDark }: Props) {
  const classes = cn("slash", size === "sm" ? "slash-sm" : "slash-lg", `slash-${variant}`, onDark && "focus-ring-light", className);
  if (href) {
    return (
      <Link href={href} className={classes} onClick={onClick}>
        <span className="relative">{children}</span>
      </Link>
    );
  }
  return (
    <button type={type} className={classes} onClick={onClick}>
      <span className="relative">{children}</span>
    </button>
  );
}
