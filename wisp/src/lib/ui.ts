"use client"

/** Which dialog is open, confirmations and the phone sidebar: UI state that is never persisted. */
import { create } from "zustand"

export type SettingsTab = "profile" | "appearance" | "personalization" | "data" | "shortcuts" | "billing"

export type DialogState =
  | { type: "search" }
  | { type: "archived" }
  | { type: "project"; id?: string }
  | { type: "settings"; tab?: SettingsTab }
  | { type: "shortcuts" }
  | { type: "library" }
  | null

export interface ConfirmRequest {
  title: string
  description: string
  action: string
  onConfirm: () => void
}

interface UiState {
  dialog: DialogState
  confirm: ConfirmRequest | null
  /** The sidebar sheet on phones. */
  mobileNav: boolean
  /** Asks a chat title to switch to its inline editor. */
  renaming: string | null
  /** Asks a question to open its editor (↑ in an empty composer). */
  editing: string | null
}

export const useUi = create<UiState>()(() => ({ dialog: null, confirm: null, mobileNav: false, renaming: null, editing: null }))

export const ui = {
  open: (dialog: DialogState) => useUi.setState({ dialog, mobileNav: false }),
  close: () => useUi.setState({ dialog: null }),
  confirm: (req: ConfirmRequest) => useUi.setState({ confirm: req }),
  set: (patch: Partial<UiState>) => useUi.setState(patch),
}
