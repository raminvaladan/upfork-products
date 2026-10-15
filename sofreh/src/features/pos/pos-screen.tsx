"use client";

import { Forbidden } from "@/components/domain/can";
import { Ready } from "@/components/domain/ready";
import { PosSkeleton } from "./pos-skeleton";
import { PosView } from "./pos-view";
import { useOperator } from "./use-pos";

export function PosScreen() {
  return (
    <Ready fallback={<PosSkeleton />}>
      <PosGate />
    </Ready>
  );
}

function PosGate() {
  const op = useOperator();
  if (!op.can("pos")) {
    return (
      <div className="grid flex-1 place-items-center overflow-auto px-4">
        <Forbidden resource="pos" />
      </div>
    );
  }
  return <PosView />;
}
