"use client";

import { useDraggable } from "@dnd-kit/core";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { useLocale } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Ticket } from "./model";
import { TicketCard } from "./ticket-card";

/** What every card on screen shares (selection, fresh flashes, holds, the bump-bar numbers). */
export type CardCommon = {
  station: string;
  editable: boolean;
  selectedId: string | null;
  holding: ReadonlySet<string>;
  fresh: ReadonlySet<string>;
  indexOf: ReadonlyMap<string, number>;
  highlight: string | null;
  /** Tickets on screen right now: a card that leaves for another lane fades at once, a bumped one slides out. */
  visible: ReadonlySet<string>;
};

const spring = { type: "spring", stiffness: 380, damping: 30 } as const;

function useSlotVariants(id: string): Variants {
  const reduce = useReducedMotion();
  const rtl = useLocale() === "fa";
  if (reduce)
    return { initial: { opacity: 0 }, enter: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.12 } } };
  return {
    initial: { opacity: 0, y: -18, scale: 0.97 },
    enter: { opacity: 1, y: 0, scale: 1, transition: spring },
    // Bump: the card slides out toward the end edge.
    exit: (visible: ReadonlySet<string> | undefined) =>
      visible?.has(id)
        ? { opacity: 0, transition: { duration: 0 } }
        : { x: rtl ? "-115%" : "115%", opacity: 0, transition: { duration: 0.32, ease: [0.2, 0.8, 0.2, 1] } },
  };
}

function Card({ ticket, common }: { ticket: Ticket; common: CardCommon }) {
  return (
    <TicketCard
      order={ticket.order}
      since={ticket.since}
      warn={ticket.warn}
      late={ticket.late}
      clearKey={ticket.clearKey}
      station={common.station}
      lane={ticket.lane}
      holding={common.holding.has(ticket.id)}
      selected={common.selectedId === ticket.id}
      index={common.indexOf.get(ticket.id)}
      fresh={common.fresh.has(ticket.id)}
      editable={common.editable}
      highlight={common.highlight}
    />
  );
}

export function TicketSlot({ ticket, common }: { ticket: Ticket; common: CardCommon }) {
  const variants = useSlotVariants(ticket.id);
  return (
    <motion.div
      layout="position"
      layoutId={`kds-${ticket.id}`}
      variants={variants}
      initial="initial"
      animate="enter"
      exit="exit"
      transition={spring}
    >
      <Card ticket={ticket} common={common} />
    </motion.div>
  );
}

/** Same, draggable between lanes (mouse: after 10 px; touch: after a short press, so lanes still scroll). */
export function DraggableTicketSlot({ ticket, common }: { ticket: Ticket; common: CardCommon }) {
  const variants = useSlotVariants(ticket.id);
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: ticket.id,
    data: { ticket },
    disabled: !common.editable,
  });
  return (
    <motion.div
      ref={setNodeRef}
      {...listeners}
      layout="position"
      layoutId={`kds-${ticket.id}`}
      variants={variants}
      initial="initial"
      animate="enter"
      exit="exit"
      transition={spring}
      className={cn("touch-manipulation", isDragging && "opacity-35")}
    >
      <Card ticket={ticket} common={common} />
    </motion.div>
  );
}

/** The floating copy under the pointer while dragging. */
export function DragGhost({ ticket, common, width }: { ticket: Ticket; common: CardCommon; width: number }): ReactNode {
  return (
    <div className="pointer-events-none rotate-[1.5deg] cursor-grabbing drop-shadow-2xl" style={{ width }}>
      <Card ticket={ticket} common={{ ...common, selectedId: null }} />
    </div>
  );
}
