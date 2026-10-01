import { cn } from "@/lib/cn";

/** A sub-page's opening: H1 at 36/44 with a 20px subtitle, left-aligned or centered. */
export function PageHeader({ title, subtitle, centered = false, className, children }: { title: string; subtitle?: string; centered?: boolean; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("page-gutter pt-12 lg:pt-14", centered && "text-center", className)}>
      <h1 className="text-h1 text-balance">{title}</h1>
      {subtitle && <p className={cn("mt-3 max-w-[720px] text-hero-sub text-fg-secondary text-balance", centered && "mx-auto")}>{subtitle}</p>}
      {children}
    </div>
  );
}
