"use client";

import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { parseAsString, useQueryState } from "nuqs";
import { Ready } from "@/components/domain/ready";
import { Skeleton } from "@/components/ui/skeleton";
import { StageDone } from "./stage-done";
import { StageIdle } from "./stage-idle";
import { StageOrder } from "./stage-order";
import { StagePayment } from "./stage-payment";
import { useDraftTotals, useRegisterDraft } from "./use-draft";

/** The customer-facing display: follows the register's ticket live (`?register=reg-1`). */
export function CustomerScreen() {
  return (
    <div className="min-h-svh bg-background text-foreground md:h-svh md:overflow-hidden">
      <Ready fallback={<CustomerSkeleton />}>
        <MotionConfig reducedMotion="user">
          <CustomerView />
        </MotionConfig>
      </Ready>
    </div>
  );
}

function CustomerView() {
  const [registerId] = useQueryState("register", parseAsString.withDefault("reg-1"));
  const draft = useRegisterDraft(registerId);
  const totals = useDraftTotals(draft);
  const reduce = useReducedMotion();
  const stage = !draft || !totals ? "idle" : draft.stage;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={stage}
        className="h-full"
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
      >
        {stage === "idle" || !draft || !totals ? (
          <StageIdle />
        ) : stage === "ordering" ? (
          <StageOrder draft={draft} totals={totals} />
        ) : stage === "payment" ? (
          <StagePayment draft={draft} totals={totals} />
        ) : (
          <StageDone draft={draft} />
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function CustomerSkeleton() {
  return (
    <div className="grid h-full grid-cols-[5fr_6fr]" aria-busy>
      <div className="flex flex-col justify-between bg-sidebar p-12">
        <Skeleton className="h-12 w-44 bg-sidebar-accent" />
        <div className="space-y-4">
          <Skeleton className="h-16 w-80 bg-sidebar-accent" />
          <Skeleton className="h-10 w-64 bg-sidebar-accent" />
        </div>
        <Skeleton className="h-20 w-full bg-sidebar-accent" />
      </div>
      <div className="grid place-items-center p-10">
        <Skeleton className="size-72 rounded-full" />
      </div>
    </div>
  );
}
