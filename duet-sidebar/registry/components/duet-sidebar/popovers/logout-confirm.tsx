"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useDuet } from "../context";
import { Check } from "../marks";
import { Popover } from "./popover";

/**
 * "Sign out of Playtide?" anchored to whatever asked (the Log out row or icon, or the account popover's trigger).
 * A promise from `onLogout` shows a spinner, then a check; Cancel puts focus back where it was.
 */
export default function LogoutConfirm() {
  const ctx = useDuet();
  const confirm = ctx.confirm!;
  const [phase, setPhase] = React.useState<"ask" | "busy" | "done">("ask");
  const cancelRef = React.useRef<HTMLButtonElement | null>(null);
  const titleId = `${ctx.ids.base}-signout-title`;
  const placement = confirm.from === "dock" ? (ctx.edge === "left" ? "right" : "left") : ctx.mode === "mobile" ? "top" : "top-start";
  const timer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const signOut = async () => {
    if (phase !== "ask") return;
    setPhase("busy");
    try {
      await ctx.logout();
      setPhase("done");
      ctx.announce(ctx.labels.signedOut);
      timer.current = window.setTimeout(() => ctx.closeConfirm(), 700);
    } catch {
      setPhase("ask");
    }
  };

  return (
    <Popover
      open
      anchor={confirm.anchor}
      dock={confirm.from === "dock" && ctx.mode !== "mobile" ? { el: () => ctx.dom.get("dock"), edge: ctx.edge } : undefined}
      placement={placement}
      offset={confirm.from === "dock" ? 12 : 10}
      className="duet-confirm"
      dialog
      role="alertdialog"
      labelledBy={titleId}
      initialFocus={cancelRef}
      returnFocus={confirm.anchor}
      onClose={() => phase !== "busy" && ctx.closeConfirm()}
    >
      <p className="duet-confirm-title" id={titleId}>
        {ctx.labels.signOutTitle(ctx.brand.name)}
      </p>
      <p className="duet-confirm-body">{ctx.labels.signOutBody}</p>
      <div className="duet-confirm-actions">
        <button ref={cancelRef} type="button" className="duet-btn duet-btn-quiet" disabled={phase !== "ask"} onClick={() => ctx.closeConfirm()}>
          {ctx.labels.cancel}
        </button>
        <button
          type="button"
          className="duet-btn duet-btn-solid"
          aria-busy={phase === "busy" || undefined}
          data-done={phase === "done" ? "" : undefined}
          onClick={signOut}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={phase}
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
            >
              {phase === "busy" ? (
                <>
                  <span className="duet-spinner" aria-hidden="true" />
                  <span className="duet-sr">{ctx.labels.signingOut}</span>
                </>
              ) : phase === "done" ? (
                <>
                  <Check />
                  <span className="duet-sr">{ctx.labels.signedOut}</span>
                </>
              ) : (
                ctx.labels.signOut
              )}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </Popover>
  );
}
