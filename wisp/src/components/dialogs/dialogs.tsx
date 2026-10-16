"use client"

import { useUi } from "@/lib/ui"
import { PromptLibraryDialog } from "./prompt-library"

/** Every app dialog, loaded on first use (this module is code-split from the shell). */
export function Dialogs() {
  const dialog = useUi((s) => s.dialog)
  return (
    <>
      <PromptLibraryDialog open={dialog?.type === "library"} />
    </>
  )
}
