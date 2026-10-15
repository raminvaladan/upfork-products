/* eslint-disable @next/next/no-img-element -- pre-sized WebP dish photos (scripts/dish-photos.mjs), like DishPhoto */
"use client";

/**
 * Brand scenes built from the real dish photos: the sofreh spread (a top-down feast on a termeh cloth), the
 * kitchen pass (plates under the heat lamps), a promo card and the auth panel. They fill their box; size it
 * from the outside.
 */
import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { GirihPattern, LogoMark } from "@/components/brand/logo";
import { dishPhotoSrc, DishPhoto } from "./dish-image";

/** Where each round plate sits on the cloth: x/y centre and diameter in % of the width; r = rotation. */
const SPREAD: { id: string; x: number; y: number; d: number; r: number }[] = [
  { id: "mixed-grill-platter", x: 50, y: 50, d: 36, r: 0 },
  { id: "shirazi-salad", x: 20, y: 28, d: 20, r: -12 },
  { id: "kashk-bademjan", x: 22, y: 74, d: 22, r: 18 },
  { id: "saffron-joojeh", x: 80, y: 26, d: 24, r: 10 },
  { id: "mirza-ghasemi", x: 79, y: 76, d: 20, r: -8 },
  { id: "mint-doogh", x: 37, y: 13, d: 11, r: 0 },
  { id: "saffron-rose-tea", x: 64, y: 88, d: 11, r: 0 },
  { id: "faloodeh-shirazi", x: 6, y: 50, d: 13, r: 0 },
  { id: "barg", x: 95, y: 52, d: 16, r: 22 },
];

/** A top-down Persian feast on a saffron-and-pomegranate cloth. */
export function SofrehSpread({ className, children }: { className?: string; children?: ReactNode }) {
  const id = useId().replace(/:/g, "");
  return (
    <div className={cn("relative isolate overflow-hidden bg-[#7A2532]", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,#A63544_0%,#7A2532_55%,#4A1620_100%)]" />
      <GirihPattern className="absolute inset-0 text-[#F7C873]" opacity={0.16} id={`spread-${id}`} />
      <div className="absolute inset-[6%] rounded-[28px] border-2 border-dashed border-[#F7C873]/30" />
      {SPREAD.map((s) => (
        <span
          key={s.id}
          className="absolute aspect-square overflow-hidden rounded-full shadow-[0_18px_30px_-12px_rgb(0_0_0/0.6),0_0_0_5px_rgb(255_250_241/0.95)]"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.d}%`, transform: `translate(-50%, -50%) rotate(${s.r}deg)` }}
        >
          <img src={dishPhotoSrc(s.id, s.d > 25 ? "md" : "sq")} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
        </span>
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(80%_70%_at_50%_50%,transparent_55%,rgb(0_0_0/0.35))]" />
      {children}
    </div>
  );
}

const PASS = ["koobideh", "margherita", "grilled-salmon", "double-smash-burger", "tiramisu"];

/** The pass: plates waiting under the heat lamps on a steel shelf. */
export function KitchenPass({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={cn("relative isolate overflow-hidden bg-[#15110E]", className)}>
      <div className="absolute inset-x-0 top-0 flex justify-around">
        {PASS.map((_, i) => (
          <span key={i} className="h-[60%] w-[18%] bg-[radial-gradient(60%_100%_at_50%_0%,rgb(255_170_60/0.45),transparent_70%)]" style={{ aspectRatio: "1 / 1.4" }} />
        ))}
      </div>
      <div className="absolute inset-x-0 top-0 flex justify-around px-[4%]">
        {PASS.map((_, i) => (
          <span key={i} className="mt-[3%] h-[6%] w-[12%] min-h-2 rounded-b-full bg-gradient-to-b from-[#3A3330] to-[#1C1714] shadow-[0_6px_16px_rgb(255_170_60/0.5)]" />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-[14%] flex items-end justify-around px-[3%]">
        {PASS.map((p, i) => (
          <span key={p} className="relative aspect-square w-[17%] overflow-hidden rounded-full shadow-[0_14px_24px_-10px_rgb(0_0_0/0.8),0_0_0_4px_rgb(245_240_232)]" style={{ transform: `translateY(${i % 2 ? 6 : 0}%)` }}>
            <img src={dishPhotoSrc(p, "sq")} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
          </span>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[16%] bg-gradient-to-b from-[#B8BEC4] via-[#8E959C] to-[#5D646B]" />
      <div className="absolute inset-x-0 bottom-[16%] h-[2px] bg-white/60" />
      {children}
    </div>
  );
}

/** A promotion card: the dish photo, a warm gradient and room for a title. */
export function PromoScene({ itemId, title, subtitle, badge, className }: { itemId: string; title: ReactNode; subtitle?: ReactNode; badge?: ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate overflow-hidden rounded-2xl bg-[#2C1D15] text-white", className)}>
      <DishPhoto itemId={itemId} className="absolute inset-0 size-full object-cover" sizes="(min-width: 768px) 480px, 100vw" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1B120D]/90 via-[#1B120D]/30 to-transparent" />
      {badge ? <span className="absolute start-4 top-4 rounded-full bg-[#F2AE45] px-2.5 py-1 text-xs font-bold text-[#2C1D15]">{badge}</span> : null}
      <div className="absolute inset-x-4 bottom-4">
        <p className="font-display text-2xl leading-tight font-semibold rtl:font-bold">{title}</p>
        {subtitle ? <p className="mt-1 text-sm text-white/80">{subtitle}</p> : null}
      </div>
    </div>
  );
}

const AUTH = ["mixed-grill-platter", "saffron-rose-tea", "margherita", "faloodeh-shirazi"];

/** The photo half of the sign-in pages: a tall feast photo with three small plates and the mark. */
export function AuthInterior({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={cn("relative isolate overflow-hidden bg-[#2C1D15]", className)}>
      <img src={dishPhotoSrc(AUTH[0], "lg")} alt="" className="absolute inset-0 size-full scale-110 object-cover" decoding="async" />
      <div className="absolute inset-0 bg-[linear-gradient(160deg,rgb(27_18_13/0.15),rgb(27_18_13/0.85))]" />
      <GirihPattern className="absolute inset-0 text-[#F7C873]" opacity={0.08} id="auth-girih" />
      <div className="absolute end-[8%] top-[10%] flex flex-col gap-3">
        {AUTH.slice(1).map((p, i) => (
          <motion.span
            key={p}
            className="block aspect-square w-20 overflow-hidden rounded-full shadow-xl ring-4 ring-[#FFF8EE]/90 lg:w-24"
            style={{ x: i === 1 ? -28 : 0 }}
            animate={{ y: [0, -10, 0], rotate: [0, i % 2 ? 3 : -3, 0] }}
            transition={{ duration: 6 + i * 1.3, repeat: Infinity, ease: "easeInOut", delay: i * 0.8 }}
          >
            <img src={dishPhotoSrc(p, "sq")} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
          </motion.span>
        ))}
      </div>
      <div className="absolute start-[8%] top-[8%]">
        <LogoMark size={44} />
      </div>
      {children}
    </div>
  );
}
