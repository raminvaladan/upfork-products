"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useDuet } from "../context";
import { Crown, Receipt, SignOut, UserCircle, UserSwitch } from "../glyphs";
import { ChevronRight } from "../marks";
import { Avatar, Roll } from "../parts";
import { Popover } from "./popover";

/**
 * The account popover, from the panel's profile row (upward) or the dock's avatar (beside it): the photo, name and
 * handle, the plan chip with one slow shimmer as it opens, the renewal date, and Your channel, Switch account (inline),
 * Purchases & memberships and Sign out.
 */
export default function AccountPopover() {
  const ctx = useDuet();
  const account = ctx.account!;
  const from = ctx.accountFrom;
  const [switching, setSwitching] = React.useState(false);
  const titleId = `${ctx.ids.base}-account-title`;

  const dom = ctx.dom;
  const trigger = () => dom.get(from === "dock" ? "avatar" : "profile");
  const placement = from === "dock" ? (ctx.edge === "left" ? "right-end" : "left-end") : "top-start";
  const others = account.others ?? [];

  const optionClass = "duet-option";
  const link = (href: string | undefined, children: React.ReactNode, icon: React.ReactNode) =>
    href ? (
      ctx.renderLink({ className: optionClass, href, tabIndex: 0, onClick: () => ctx.closeAccount(), children: <>{icon}{children}</> })
    ) : (
      <button type="button" className={optionClass} onClick={() => ctx.closeAccount()}>
        {icon}
        {children}
      </button>
    );

  return (
    <Popover
      open
      anchor={trigger}
      dock={from === "dock" ? { el: () => dom.get("dock"), edge: ctx.edge } : undefined}
      placement={placement}
      offset={from === "dock" ? 12 : 10}
      className="duet-account"
      dialog
      labelledBy={titleId}
      ignore={[trigger]}
      returnFocus={trigger}
      onClose={() => ctx.closeAccount()}
    >
      <div className="duet-account-head">
        <Avatar src={account.avatar} name={account.name} className="duet-account-avatar" eager />
        <div className="duet-account-who">
          <div className="duet-account-name" id={titleId}>
            <Roll text={account.name} />
          </div>
          {account.handle ? <div className="duet-account-handle">{account.handle}</div> : null}
          {account.plan ? (
            <div className="duet-plan">
              <span className="duet-plan-chip">
                <Crown />
                {account.plan}
                {ctx.reduced ? null : (
                  <motion.span
                    className="duet-plan-shine"
                    aria-hidden="true"
                    initial={{ x: "-110%" }}
                    animate={{ x: "110%" }}
                    transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1], delay: 0.18 }}
                  />
                )}
              </span>
              {account.renews ? <span className="duet-plan-renews">{ctx.labels.renews(account.renews)}</span> : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="duet-menu">
        {link(account.href, <span className="duet-option-label">{ctx.labels.yourChannel}</span>, <UserCircle />)}
        {others.length ? (
          <>
            <button type="button" className={optionClass} aria-expanded={switching} onClick={() => setSwitching((v) => !v)}>
              <UserSwitch />
              <span className="duet-option-label">{ctx.labels.switchAccount}</span>
              <span className="duet-option-end">
                <ChevronRight className="duet-flip" />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {switching ? (
                <motion.div
                  key="others"
                  className="duet-others"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={ctx.reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 }}
                >
                  <div className="duet-others-list" role="group" aria-label={ctx.labels.switchAccount}>
                    {others.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        className={optionClass}
                        onClick={() => {
                          ctx.switchAccount(o.id);
                          setSwitching(false);
                        }}
                      >
                        <Avatar src={o.avatar} name={o.name} className="duet-option-avatar" />
                        <span className="duet-option-label">
                          {o.name}
                          {o.handle ? <span className="duet-option-sub">{o.handle}</span> : null}
                        </span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </>
        ) : null}
        {link(account.purchasesHref, <span className="duet-option-label">{ctx.labels.purchases}</span>, <Receipt />)}
        <button
          type="button"
          className={optionClass}
          aria-haspopup="dialog"
          onClick={() => {
            ctx.askLogout(from === "dock" ? "dock" : "panel", trigger);
          }}
        >
          <SignOut />
          <span className="duet-option-label">{ctx.labels.signOut}</span>
        </button>
      </div>
    </Popover>
  );
}
