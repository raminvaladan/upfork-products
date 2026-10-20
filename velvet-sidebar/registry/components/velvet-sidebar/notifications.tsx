"use client";

import { motion } from "motion/react";
import * as React from "react";
import { useVelvet } from "./context";
import { anchorFor, Popover, type ElementSource } from "./popover";
import type { VelvetNotification } from "./types";

function EmptyBell() {
  const raw = React.useId();
  const id = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 96 96" className="vs-empty__art" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="46%" r="50%">
          <stop offset="0" stopColor="var(--vs-accent)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--vs-accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--vs-text-strong)" stopOpacity="0.95" />
          <stop offset="1" stopColor="var(--vs-text-strong)" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="46" r="46" fill={`url(#${id}-glow)`} />
      <path
        d="M48 22c-10.5 0-18 8.2-18 18.6v9.6c0 2.6-1 5.1-2.8 7l-2.4 2.6c-1.5 1.6-.4 4.2 1.8 4.2h42.8c2.2 0 3.3-2.6 1.8-4.2l-2.4-2.6a10.2 10.2 0 0 1-2.8-7v-9.6C66 30.2 58.5 22 48 22Z"
        fill={`url(#${id}-body)`}
      />
      <path d="M41.5 69.5a6.6 6.6 0 0 0 13 0" fill="none" stroke="var(--vs-text-strong)" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />
      <path d="M44 24.5a4 4 0 0 1 8 0" fill="none" stroke="var(--vs-text-strong)" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="64" cy="30" r="5" fill="var(--vs-accent)" />
    </svg>
  );
}

export function NotificationsPopover({
  open,
  anchorEl,
  items,
  readIds,
  onRead,
  onReadAll,
  onClose,
  returnFocus,
  id,
}: {
  open: boolean;
  anchorEl: ElementSource;
  items: VelvetNotification[];
  readIds: Set<string>;
  onRead: (id: string) => void;
  onReadAll: () => void;
  onClose: () => void;
  returnFocus: React.RefObject<HTMLElement | null>;
  id: string;
}) {
  const ctx = useVelvet();
  const { labels } = ctx;
  const titleId = React.useId();
  const anyUnread = items.some((n) => n.unread && !readIds.has(n.id));

  return (
    <Popover
      open={open}
      {...anchorFor(ctx, anchorEl, "start")}
      onClose={onClose}
      ignore={[returnFocus]}
      dialog
      labelledBy={titleId}
      returnFocus={returnFocus}
      className="vs-pop vs-notes"
      id={id}
    >
      <div className="vs-pop__head">
        <p id={titleId} className="vs-pop__title">
          {labels.notifications}
        </p>
        {items.length > 0 ? (
          <button type="button" className="vs-pop__action" onClick={onReadAll} disabled={!anyUnread}>
            {labels.markAllRead}
          </button>
        ) : null}
      </div>
      {items.length === 0 ? (
        <div className="vs-empty">
          <EmptyBell />
          <p className="vs-empty__title">{labels.allCaughtUp}</p>
          <p className="vs-empty__body">{labels.allCaughtUpBody}</p>
        </div>
      ) : (
        <ul className="vs-notes__list">
          {items.map((n, i) => {
            const unread = !!n.unread && !readIds.has(n.id);
            const inner = (
              <>
                {n.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="vs-note__thumb" src={n.image} alt="" width={56} height={32} decoding="async" />
                ) : (
                  <span className="vs-note__thumb vs-note__thumb--blank" aria-hidden="true" />
                )}
                <span className="vs-note__text">
                  <span className="vs-note__title">{n.title}</span>
                  {n.body ? <span className="vs-note__body">{n.body}</span> : null}
                  <span className="vs-note__time">{n.time}</span>
                </span>
                {unread ? <span className="vs-note__dot" aria-label={labels.isNew} /> : null}
              </>
            );
            return (
              <motion.li
                key={n.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.03 * i, type: "spring", stiffness: 420, damping: 32 }}
              >
                {n.href ? (
                  <a className="vs-note" data-unread={unread ? "" : undefined} href={n.href} onClick={() => onRead(n.id)}>
                    {inner}
                  </a>
                ) : (
                  <button type="button" className="vs-note" data-unread={unread ? "" : undefined} onClick={() => onRead(n.id)}>
                    {inner}
                  </button>
                )}
              </motion.li>
            );
          })}
        </ul>
      )}
    </Popover>
  );
}
