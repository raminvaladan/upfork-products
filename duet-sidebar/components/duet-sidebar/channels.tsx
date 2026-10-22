"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useDuet } from "./context";
import { Avatar } from "./parts";
import type { DuetItem } from "./types";

/** The height spring for the list: measured by motion, no jump for the rows below. */
const ACCORDION = { type: "spring", stiffness: 420, damping: 40 } as const;

/** Up to five channels under Subscriptions, with LIVE or a fresh dot, and "Show all (n)". */
export function Channels({ item, open, id }: { item: DuetItem; open: boolean; id: string }) {
  const ctx = useDuet();
  const channels = (item.channels ?? []).slice(0, 5);
  const total = item.channelsTotal ?? item.channels?.length ?? 0;
  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          key="channels"
          id={id}
          className="duet-channels"
          initial={{ height: 0 }}
          animate={{ height: "auto" }}
          exit={{ height: 0 }}
          transition={ctx.reduced ? { duration: 0 } : ACCORDION}
        >
          <ul className="duet-channels-list" aria-label={item.label}>
            {channels.map((c, i) => {
              const inner = (
                <>
                  <Avatar src={c.avatar} name={c.name} className="duet-channel-avatar" />
                  <span className="duet-channel-name">{c.name}</span>
                  {c.live ? (
                    <span className="duet-live">{ctx.labels.live}</span>
                  ) : c.fresh ? (
                    <span className="duet-fresh" role="img" aria-label={ctx.labels.fresh} />
                  ) : null}
                </>
              );
              const props = {
                className: "duet-channel",
                "data-roving": "",
                "data-duet-id": `${item.id}:${c.id}`,
                "data-duet-channel-of": item.id,
                tabIndex: -1,
                onClick: () => {
                  ctx.onChannelSelect?.(c, item);
                  ctx.select(item.id, "channel");
                },
              };
              return (
                <motion.li
                  key={c.id}
                  initial={ctx.reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34, delay: 0.04 + i * 0.025 }}
                >
                  {c.href ? (
                    ctx.renderLink({ ...props, href: c.href, children: inner })
                  ) : (
                    <button type="button" {...props}>
                      {inner}
                    </button>
                  )}
                </motion.li>
              );
            })}
            <motion.li
              initial={ctx.reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 34, delay: 0.04 + channels.length * 0.025 }}
            >
              {item.channelsHref ? (
                ctx.renderLink({
                  className: "duet-channel duet-channel-all",
                  "data-roving": "",
                  "data-duet-id": `${item.id}:all`,
                  "data-duet-channel-of": item.id,
                  tabIndex: -1,
                  href: item.channelsHref,
                  onClick: () => ctx.select(item.id, "channel"),
                  children: ctx.labels.showAll(total),
                })
              ) : (
                <button
                  type="button"
                  className="duet-channel duet-channel-all"
                  data-roving=""
                  data-duet-id={`${item.id}:all`}
                  data-duet-channel-of={item.id}
                  tabIndex={-1}
                  onClick={() => ctx.select(item.id, "channel")}
                >
                  {ctx.labels.showAll(total)}
                </button>
              )}
            </motion.li>
          </ul>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
