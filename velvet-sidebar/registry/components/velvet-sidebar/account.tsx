"use client";

import { ArrowLeftRight, Check, ChevronRight, Lock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useVelvet } from "./context";
import { anchorFor, Popover, type ElementSource } from "./popover";
import type { VelvetProfile } from "./types";

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** A round photo with an initials fallback that only shows if the photo fails. */
export function Avatar({ profile, size, className }: { profile: VelvetProfile; size: number; className?: string }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <span className={className ? `vs-avatar ${className}` : "vs-avatar"} style={{ width: size, height: size }}>
      {failed || !profile.avatar ? (
        <span className="vs-avatar__initials" style={{ fontSize: Math.round(size * 0.36) }}>
          {initials(profile.name)}
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.avatar} alt="" width={size} height={size} decoding="async" draggable={false} onError={() => setFailed(true)} />
      )}
    </span>
  );
}

/** The card's photo: a new profile wipes in as a circle growing from the middle, over the old one. */
function WipeAvatar({ profile, reduced }: { profile: VelvetProfile; reduced: boolean }) {
  const [layers, setLayers] = React.useState<VelvetProfile[]>([profile]);
  if (layers[layers.length - 1]?.id !== profile.id) setLayers([...layers.slice(-1), profile]);
  return (
    <span className="vs-card__avatar">
      {layers.map((p, i) => (
        <motion.span
          key={p.id}
          className="vs-card__avatar-layer"
          initial={i === 0 || reduced ? false : { clipPath: "circle(0% at 50% 50%)" }}
          animate={{ clipPath: "circle(75% at 50% 50%)" }}
          transition={{ duration: 0.34, ease: [0.3, 0.7, 0.2, 1] }}
          onAnimationComplete={() => {
            if (i === layers.length - 1 && layers.length > 1) setLayers([p]);
          }}
        >
          <Avatar profile={p} size={44} />
        </motion.span>
      ))}
      {profile.kids ? <span className="vs-card__kids">KIDS</span> : null}
    </span>
  );
}

export function AccountCard({
  profile,
  open,
  onOpen,
  buttonRef,
  controls,
}: {
  profile: VelvetProfile;
  open: boolean;
  onOpen: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  controls: string;
}) {
  const { labels, collapsed, reduced, dir } = useVelvet();
  return (
    <button
      ref={buttonRef}
      type="button"
      className="vs-card"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      onClick={onOpen}
    >
      <motion.span
        className="vs-card__avatar-wrap"
        initial={false}
        animate={{ scale: collapsed ? 40 / 44 : 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
      >
        <WipeAvatar profile={profile} reduced={reduced} />
      </motion.span>
      <motion.span
        className="vs-card__text"
        initial={false}
        animate={{ opacity: collapsed ? 0 : 1, x: collapsed ? (dir === "rtl" ? 6 : -6) : 0 }}
        transition={collapsed ? { duration: 0.12 } : { duration: 0.24, delay: 0.16 }}
      >
        <span className="vs-card__name">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={profile.id}
              className="vs-card__name-text"
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              exit={{ y: "-100%", opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            >
              {profile.name}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="vs-card__sub">
          <ArrowLeftRight className="vs-card__sub-glyph" strokeWidth={2.2} aria-hidden="true" />{" "}
          {labels.switchAccount}
        </span>
      </motion.span>
      <motion.span
        className="vs-card__chev"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: collapsed ? 0 : 1 }}
        transition={{ duration: collapsed ? 0.1 : 0.2, delay: collapsed ? 0 : 0.2 }}
      >
        <ChevronRight strokeWidth={2.2} />
      </motion.span>
    </button>
  );
}

function PinPad({ profile, onDone, onBack }: { profile: VelvetProfile; onDone: (pin: string) => Promise<boolean>; onBack: () => void }) {
  const { labels } = useVelvet();
  const [digits, setDigits] = React.useState(["", "", "", ""]);
  const [error, setError] = React.useState(false);
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  React.useEffect(() => {
    refs.current[0]?.focus();
  }, []);
  const set = (i: number, v: string) => {
    const d = v.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = d;
    setDigits(next);
    setError(false);
    if (d && i < 3) refs.current[i + 1]?.focus();
    if (next.every(Boolean)) {
      void onDone(next.join("")).then((ok) => {
        if (!ok) {
          setError(true);
          setDigits(["", "", "", ""]);
          refs.current[0]?.focus();
        }
      });
    }
  };
  return (
    <div className="vs-pin">
      <Avatar profile={profile} size={56} className="vs-pin__avatar" />
      <p className="vs-pin__title">{labels.enterPin(profile.name)}</p>
      <motion.div
        className="vs-pin__boxes"
        animate={error ? { x: [0, -8, 7, -5, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
      >
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="vs-pin__box"
            inputMode="numeric"
            autoComplete="off"
            maxLength={1}
            value={d}
            aria-label={`${labels.enterPin(profile.name)}, ${i + 1} / 4`}
            onChange={(e) => set(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
            }}
          />
        ))}
      </motion.div>
      <p className="vs-pin__error" role="alert">
        {error ? labels.wrongPin : ""}
      </p>
      <button type="button" className="vs-btn vs-btn--ghost vs-btn--sm" onClick={onBack}>
        {labels.cancel}
      </button>
    </div>
  );
}

export function ProfileSwitcher({
  open,
  anchorEl,
  profiles,
  current,
  onPick,
  onClose,
  onManage,
  verifyPin,
  returnFocus,
  id,
}: {
  open: boolean;
  anchorEl: ElementSource;
  profiles: VelvetProfile[];
  current: string;
  onPick: (id: string) => void;
  onClose: () => void;
  onManage?: () => void;
  verifyPin?: (id: string, pin: string) => boolean | Promise<boolean>;
  returnFocus: React.RefObject<HTMLElement | null>;
  id: string;
}) {
  const ctx = useVelvet();
  const { labels } = ctx;
  const [locked, setLocked] = React.useState<VelvetProfile | null>(null);
  const titleId = React.useId();
  const [prevOpen, setPrevOpen] = React.useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (!open) setLocked(null);
  }

  return (
    <Popover
      open={open}
      {...anchorFor(ctx, anchorEl, "start")}
      onClose={onClose}
      ignore={[returnFocus]}
      dialog
      labelledBy={titleId}
      returnFocus={returnFocus}
      className="vs-pop vs-profiles"
      id={id}
    >
      <p id={titleId} className="vs-pop__title vs-pop__title--center">
        {labels.whoIsWatching}
      </p>
      <AnimatePresence mode="wait" initial={false}>
        {locked ? (
          <motion.div key="pin" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
            <PinPad
              profile={locked}
              onBack={() => setLocked(null)}
              onDone={async (pin) => {
                const ok = verifyPin ? await verifyPin(locked.id, pin) : true;
                if (ok) onPick(locked.id);
                return ok;
              }}
            />
          </motion.div>
        ) : (
          <motion.div key="grid" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}>
            <ul className="vs-profiles__grid">
              {profiles.map((p, i) => (
                <motion.li
                  key={p.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.03 * i, type: "spring", stiffness: 420, damping: 30 }}
                >
                  <button
                    type="button"
                    className="vs-profile"
                    aria-current={p.id === current ? "true" : undefined}
                    onClick={() => (p.locked && p.id !== current ? setLocked(p) : onPick(p.id))}
                  >
                    <span className="vs-profile__ring">
                      <Avatar profile={p} size={56} />
                      {p.id === current ? (
                        <span className="vs-profile__check" aria-hidden="true">
                          <Check strokeWidth={3} />
                        </span>
                      ) : null}
                      {p.locked ? (
                        <span className="vs-profile__lock" aria-hidden="true">
                          <Lock strokeWidth={2.4} />
                        </span>
                      ) : null}
                    </span>
                    <span className="vs-profile__name">
                      {p.name}
                      {p.kids ? <span className="vs-profile__tag">{labels.kids}</span> : null}
                    </span>
                  </button>
                </motion.li>
              ))}
            </ul>
            {onManage ? (
              <button type="button" className="vs-pop__link" onClick={onManage}>
                {labels.manageProfiles}
              </button>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </Popover>
  );
}
