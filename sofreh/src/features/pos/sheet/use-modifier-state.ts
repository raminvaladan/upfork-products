"use client";

import { useMemo, useState } from "react";
import type { Course, MenuItem, ModifierGroup, OrderLine } from "@/mock/types";
import { defaultSelection, firstInvalidGroup, priceFor, selectionFromLine, setOptionQty, toggleOption, toModifiers, unitWith, type Selection } from "../lib/lines";

/** The modifier sheet's working copy: choices, quantity, note, allergy flag, course and seat. */
export function useModifierState(item: MenuItem, groups: Record<string, ModifierGroup>, line: OrderLine | undefined, channel: Parameters<typeof priceFor>[1]) {
  const initial = () => ({
    sel: line ? selectionFromLine(line) : defaultSelection(item, groups),
    qty: line?.qty ?? 1,
    note: line?.note ?? "",
    allergy: !!line?.allergy,
    seat: line?.seat,
    course: line?.course ?? item.defaultCourse,
  });
  const [s, setS] = useState(initial);
  const [full, setFull] = useState<string | null>(null);

  const mods = useMemo(() => toModifiers(item, groups, s.sel), [item, groups, s.sel]);
  const base = line?.unitPrice ?? priceFor(item, channel);
  const unit = unitWith(base, mods);
  const invalid = useMemo(() => firstInvalidGroup(item, groups, s.sel), [item, groups, s.sel]);

  return {
    ...s,
    mods,
    base,
    unit,
    total: unit * s.qty,
    invalid,
    /** The group that just refused another choice (it is full). */
    full,
    toggle: (g: ModifierGroup, optionId: string) => {
      const next = toggleOption(g, s.sel, optionId);
      if (!next) {
        setFull(`${g.id}:${Date.now()}`);
        return;
      }
      setS((cur) => ({ ...cur, sel: next }));
    },
    setOptionQty: (groupId: string, optionId: string, qty: number) => setS((cur) => ({ ...cur, sel: setOptionQty(cur.sel, groupId, optionId, qty) })),
    setQty: (qty: number) => setS((cur) => ({ ...cur, qty })),
    setNote: (note: string) => setS((cur) => ({ ...cur, note })),
    setAllergy: (allergy: boolean) => setS((cur) => ({ ...cur, allergy })),
    setSeat: (seat: number | undefined) => setS((cur) => ({ ...cur, seat })),
    setCourse: (course: Course) => setS((cur) => ({ ...cur, course })),
    reset: () => setS((cur) => ({ sel: defaultSelection(item, groups), qty: 1, note: "", allergy: false, seat: cur.seat, course: item.defaultCourse })),
    selection: s.sel as Selection,
  };
}
