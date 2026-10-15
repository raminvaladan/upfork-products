import type { ReactNode } from "react";
import { cn } from "@/lib/aptwork/cn";
import { TextReveal } from "./TextReveal";

type Props = {
  dim: string;
  bright: string;
  as?: "h1" | "h2" | "h3";
  size?: "section" | "heading";
  align?: "center" | "left";
  /** On the fire gradient the dim line is translucent white instead of gray. */
  surface?: "dark" | "fire";
  /** Force the two parts onto separate lines. */
  stacked?: boolean;
  description?: ReactNode;
  className?: string;
  descriptionClassName?: string;
  id?: string;
};

/**
 * Two-tone editorial headline: a dimmed first phrase and a bright second one, revealed letter by letter.
 */
export function SectionHeading({
  dim,
  bright,
  as = "h2",
  size = "section",
  align = "center",
  surface = "dark",
  stacked = true,
  description,
  className,
  descriptionClassName,
  id,
}: Props) {
  const Tag = as;
  return (
    <div className={cn("flex flex-col gap-[1.6vw] max-md:gap-5", align === "center" ? "items-center text-center" : "items-start text-left", className)}>
      <TextReveal stagger={0.014}>
        <Tag id={id} className={cn(size === "section" ? "text-section" : "text-heading", "font-normal text-balance")}>
          <span className={surface === "fire" ? "text-white/70" : "tone-dim"}>{dim}</span>
          {stacked ? <br /> : " "}
          <span className="text-white">{bright}</span>
        </Tag>
      </TextReveal>
      {description && (
        <TextReveal by="lines" className={cn("max-w-[44rem]", descriptionClassName)}>
          <p className={cn("text-lead font-light", surface === "fire" ? "text-white/85" : "text-fg-soft")}>{description}</p>
        </TextReveal>
      )}
    </div>
  );
}
