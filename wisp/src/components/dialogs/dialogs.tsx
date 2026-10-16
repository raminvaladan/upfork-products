"use client"

import { useUi } from "@/lib/ui"
import { ArchivedDialog } from "./archived-dialog"
import { CommandPalette } from "./command-palette"
import { ProjectDialog } from "./project-dialog"
import { PromptLibraryDialog } from "./prompt-library"
import { SettingsDialog, ShortcutsDialog } from "./settings-dialog"

/** Every app dialog, loaded on first use (this module is code-split from the shell). */
export function Dialogs() {
  const type = useUi((s) => s.dialog?.type)
  return (
    <>
      <CommandPalette open={type === "search"} />
      <ArchivedDialog open={type === "archived"} />
      <ProjectDialog open={type === "project"} />
      <SettingsDialog open={type === "settings"} />
      <ShortcutsDialog open={type === "shortcuts"} />
      <PromptLibraryDialog open={type === "library"} />
    </>
  )
}
