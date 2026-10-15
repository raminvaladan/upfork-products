/** The settings sections, in nav order. Server-safe (the route validates against it). */
export const SETTINGS_SECTIONS = ["store", "branches", "localization", "taxes", "ordering", "payments", "hours", "reservations", "receipts", "devices", "notifications", "integrations", "appearance", "security"] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];
