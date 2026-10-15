"use client";

import { Ready } from "@/components/domain/ready";
import { Skeleton } from "@/components/ui/skeleton";
import { unlockAudio } from "@/features/kds/chime";
import { BoardView } from "./board-view";

/** The order board route: a guest-facing TV, no login, no shell. Any tap unlocks the chime. */
export function BoardScreen() {
  return (
    <div className="min-h-svh bg-background text-foreground" onPointerDownCapture={() => void unlockAudio()}>
      <Ready fallback={<BoardSkeleton />}>
        <BoardView />
      </Ready>
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="flex h-svh flex-col" aria-busy>
      <div className="flex items-center gap-5 px-12 pt-8 pb-6">
        <Skeleton className="size-16 rounded-2xl" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-9 w-96" />
          <Skeleton className="h-5 w-72" />
        </div>
        <Skeleton className="h-14 w-40" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[2fr_3fr] gap-8 px-12">
        <Skeleton className="rounded-[1.75rem]" />
        <Skeleton className="rounded-[1.75rem]" />
      </div>
      <Skeleton className="mx-12 mt-6 mb-8 h-[13.5rem] rounded-[1.75rem]" />
    </div>
  );
}
