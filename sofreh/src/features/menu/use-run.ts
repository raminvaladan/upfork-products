"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { run } from "./api";

/** `run(call, successMessage?, undo?)` with the app's rolled-back error message. */
export function useRun() {
  const tc = useTranslations("common");
  return useCallback(
    (call: Promise<unknown>, success?: string, undo?: () => void) =>
      run(call, {
        success,
        error: tc("demo.rolledBack"),
        errorHint: tc("demo.rolledBackHint"),
        undo: undo ? { label: tc("actions.undo"), onUndo: undo } : undefined,
      }),
    [tc],
  );
}
