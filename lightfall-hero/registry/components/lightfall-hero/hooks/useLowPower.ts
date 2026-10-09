"use client";

import { useEffect, useState } from "react";

type Battery = EventTarget & { charging: boolean; level: number };

/**
 * True when the device asks us to go easy: `prefers-reduced-data`, or a battery that is under 20% and not charging.
 * Starts false (server and first render) and updates once the browser has answered.
 */
export function useLowPower(): boolean {
  const [low, setLow] = useState(false);
  useEffect(() => {
    let battery: Battery | null = null;
    let dataLow = false;
    let batteryLow = false;
    let dead = false;
    const mq = window.matchMedia?.("(prefers-reduced-data: reduce)");
    const update = () => {
      if (!dead) setLow(dataLow || batteryLow);
    };
    const onData = () => {
      dataLow = !!mq?.matches;
      update();
    };
    const onBattery = () => {
      batteryLow = !!battery && !battery.charging && battery.level < 0.2;
      update();
    };
    mq?.addEventListener("change", onData);
    onData();
    const nav = navigator as Navigator & { getBattery?: () => Promise<Battery> };
    nav
      .getBattery?.()
      .then((b) => {
        if (dead) return;
        battery = b;
        b.addEventListener("chargingchange", onBattery);
        b.addEventListener("levelchange", onBattery);
        onBattery();
      })
      .catch(() => {});
    return () => {
      dead = true;
      mq?.removeEventListener("change", onData);
      battery?.removeEventListener("chargingchange", onBattery);
      battery?.removeEventListener("levelchange", onBattery);
    };
  }, []);
  return low;
}
