import { DarkTop } from "@/components/marketly/layout/DarkTop";
import { cn } from "@/lib/utils";

/**
 * A sub-page's opening: a black band under the dark header with the H1 at 36/44 and a 20px subtitle, left-aligned
 * or centered. The page's content follows on a `Sheet`, whose rounded corners overlap the band.
 */
export function PageHeader({ title, subtitle, centered = false, className, children }: { title: string; subtitle?: string; centered?: boolean; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("bg-hero pt-[112px] pb-16 text-white lg:pt-[128px] lg:pb-[72px]", className)}>
      <DarkTop />
      <div className={cn("page-gutter", centered && "text-center")}>
        <h1 className="font-display text-h1 text-balance lg:text-[44px] lg:leading-[52px]">{title}</h1>
        {subtitle && <p className={cn("mt-3 max-w-[720px] text-hero-sub text-on-dark-secondary text-balance", centered && "mx-auto")}>{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
