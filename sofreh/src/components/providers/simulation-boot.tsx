"use client";

import { useEffect } from "react";
import { site } from "@/config/site";
import { startSimulation } from "@/mock/simulation/engine";
import { commit, getDb, onLeader, simNow } from "@/store/db";

/** Starts the live demo in whichever tab leads (one at a time across all open tabs). */
export function SimulationBoot() {
  useEffect(() => {
    if (!site.demo.enabled) return;
    onLeader(() => startSimulation({ getDb, simNow, commit: (r, m) => void commit(r, m), seed: site.demo.seed }));
  }, []);
  return null;
}
