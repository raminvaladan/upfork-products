import type * as React from "react";

/** Any icon component: lucide-react's, or your own SVG that takes a className. */
export type VelvetIcon = React.ComponentType<{
  className?: string;
  strokeWidth?: number;
  fill?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

/** What a row shows when the pointer rests on it (fine pointers only; never the only way to reach anything). */
export type VelvetPreview =
  | { kind: "resume"; title: string; meta: string; image: string; progress: number; href?: string }
  | { kind: "stack"; title: string; meta: string; images: string[]; href?: string }
  | { kind: "custom"; render: () => React.ReactNode };

export type VelvetItem = {
  id: string;
  label: string;
  icon: VelvetIcon;
  /** A link row. Without it the row is a button and only reports the choice through `onValueChange`. */
  href?: string;
  /** The icon sits in a round chip: chips mark actions on your own things (resume, add, rate), bare glyphs mark places. */
  chip?: boolean;
  /** A red count (capped at 99+) or a dot. */
  badge?: number | "dot";
  /** 0..1: a progress ring round the chip (Continue watching). */
  progress?: number;
  /** A "3 NEW" capsule, or "NEW" with `true`. */
  fresh?: number | true;
  preview?: VelvetPreview;
  /** Shown in the collapsed rail's tooltips, e.g. "G H". */
  shortcut?: string;
  /** The Log out row: opens a confirm instead of navigating. */
  action?: "logout";
  disabled?: boolean;
};

export type VelvetSection = { id: string; label: string; items: VelvetItem[] };

export type VelvetProfile = { id: string; name: string; avatar: string; kids?: boolean; locked?: boolean };

export type VelvetNotification = {
  id: string;
  title: string;
  body?: string;
  image?: string;
  time: string;
  unread?: boolean;
  href?: string;
};

export type VelvetSearch = {
  placeholder?: string;
  recent?: string[];
  trending?: string[];
  /** Titles to match while typing, beside the sidebar's own items. */
  titles?: string[];
  onSubmit?: (query: string) => void;
};

export type VelvetAccent = "crimson" | "ember" | "violet" | "emerald" | "ice" | (string & {});
export type VelvetTheme = "dark" | "light" | "auto";

export type VelvetLinkProps = {
  href: string;
  className: string;
  children: React.ReactNode;
  "aria-current"?: "page";
  onClick: React.MouseEventHandler<HTMLElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
  tabIndex: number;
  "data-row-id": string;
  [key: `data-${string}`]: string | undefined;
  [key: `aria-${string}`]: string | undefined;
};

export type VelvetLabels = {
  nav: string;
  collapse: string;
  expand: string;
  collapseSidebar: string;
  expandSidebar: string;
  keepOpen: string;
  search: string;
  searchPlaceholder: string;
  clearSearch: string;
  recent: string;
  trending: string;
  removeRecent: (query: string) => string;
  pages: string;
  titles: string;
  noResults: (query: string) => string;
  switchAccount: string;
  whoIsWatching: string;
  manageProfiles: string;
  kids: string;
  enterPin: (name: string) => string;
  wrongPin: string;
  notifications: string;
  unread: (count: number) => string;
  markAllRead: string;
  allCaughtUp: string;
  allCaughtUpBody: string;
  signOutQuestion: (brand: string) => string;
  signOut: string;
  signedOut: string;
  cancel: string;
  resume: string;
  newCount: (count: number) => string;
  isNew: string;
  badgeCount: (label: string, count: number) => string;
  openMenu: string;
  closeMenu: string;
  windowClose: string;
  windowMinimize: string;
  windowZoom: string;
  collapsed: string;
  expanded: string;
  switchedTo: (name: string) => string;
  markedRead: (count: number) => string;
};

export type VelvetSidebarProps = {
  brand: { name: string; monogram?: string; logo?: React.ReactNode };
  sections: VelvetSection[];

  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;

  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;

  profiles?: VelvetProfile[];
  profileId?: string;
  defaultProfileId?: string;
  onProfileChange?: (id: string) => void;
  onManageProfiles?: () => void;
  /** Checks a locked profile's 4-digit PIN. Without it any PIN opens the profile (demo behaviour). */
  verifyPin?: (id: string, pin: string) => boolean | Promise<boolean>;

  notifications?: VelvetNotification[];
  onNotificationsSeen?: () => void;
  search?: false | VelvetSearch;
  onLogout?: () => void | Promise<void>;

  /** The window dots. Default true. */
  chrome?: boolean;
  /** What the dots do. By default yellow collapses, green expands and red does nothing. */
  onChrome?: { close?: () => void; minimize?: () => void; zoom?: () => void };
  /** A preset or any hex colour. Default "crimson". */
  accent?: VelvetAccent;
  /** "auto" follows a .dark / [data-theme] ancestor, then the system. Default "auto". */
  theme?: VelvetTheme;
  /** "floating" is a card with its own corners; "docked" fills the height and attaches to the page edge. */
  placement?: "floating" | "docked";
  /** Which side of the page the sidebar sits on ("left" is the start side; RTL mirrors it). */
  side?: "left" | "right";
  /** The collapsed rail opens over the page after a short hover. */
  peekOnHover?: boolean;
  /** Remembers the collapsed state and the profile in localStorage under this key. */
  persistKey?: string;
  /** Below 768px the sidebar becomes an off-canvas drawer with a menu button. Default "drawer". */
  mobile?: "drawer" | "none";
  /** Anything under the last section. */
  footer?: React.ReactNode;
  /** Plug in your router's link (next/link, react-router…). */
  renderLink?: (props: VelvetLinkProps) => React.ReactNode;
  labels?: Partial<VelvetLabels>;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
};

export type VelvetSidebarHandle = {
  collapse(): void;
  expand(): void;
  toggle(): void;
  focusSearch(): void;
};
