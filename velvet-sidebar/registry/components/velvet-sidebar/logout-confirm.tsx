"use client";

import { Check, LoaderCircle, LogOut } from "lucide-react";
import * as React from "react";
import { useVelvet } from "./context";
import { anchorFor, Popover } from "./popover";

type State = "idle" | "busy" | "done";

export function LogoutConfirm({
  open,
  rowId,
  getRow,
  returnFocus,
  onClose,
  onLogout,
}: {
  open: boolean;
  rowId: string | null;
  getRow: (id: string) => HTMLElement | undefined;
  returnFocus: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onLogout?: () => void | Promise<void>;
}) {
  const ctx = useVelvet();
  const { labels, brandName, announce } = ctx;
  const [state, setState] = React.useState<State>("idle");
  const cancelRef = React.useRef<HTMLButtonElement | null>(null);
  const titleId = React.useId();
  const { mode, edge, getShell } = ctx;
  const anchor = React.useMemo(
    () => anchorFor({ mode, edge, getShell }, () => (rowId ? getRow(rowId) : null)),
    [mode, edge, getShell, rowId, getRow],
  );

  const [prevOpen, setPrevOpen] = React.useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) setState("idle");
  }

  const confirm = async () => {
    if (state !== "idle") return;
    try {
      const result = onLogout?.();
      if (result && typeof (result as Promise<void>).then === "function") {
        setState("busy");
        await result;
      }
      setState("done");
      announce(labels.signedOut);
      window.setTimeout(onClose, 700);
    } catch {
      setState("idle");
    }
  };

  return (
    <Popover
      open={open}
      {...anchor}
      onClose={() => state !== "busy" && onClose()}
      dialog
      labelledBy={titleId}
      initialFocus={cancelRef}
      returnFocus={returnFocus}
      className="vs-pop vs-confirm"
    >
      <span className="vs-confirm__icon" aria-hidden="true">
        <LogOut strokeWidth={2} />
      </span>
      <p id={titleId} className="vs-confirm__title">
        {labels.signOutQuestion(brandName)}
      </p>
      <div className="vs-confirm__actions">
        <button ref={cancelRef} type="button" className="vs-btn vs-btn--ghost" onClick={onClose} disabled={state === "busy"}>
          {labels.cancel}
        </button>
        <button
          type="button"
          className="vs-btn vs-btn--accent"
          onClick={confirm}
          aria-busy={state === "busy" || undefined}
          data-state={state}
        >
          <span className="vs-btn__swap" aria-hidden={state !== "idle"}>
            {labels.signOut}
          </span>
          {state === "busy" ? <LoaderCircle className="vs-btn__icon vs-spin" aria-hidden="true" /> : null}
          {state === "done" ? <Check className="vs-btn__icon" strokeWidth={2.6} aria-hidden="true" /> : null}
        </button>
      </div>
    </Popover>
  );
}
