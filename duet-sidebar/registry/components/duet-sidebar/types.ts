import type * as React from "react";
import type { DuetLabels } from "./labels";

/** Any icon component: the bundled glyphs, lucide, your own SVG. */
export type DuetIcon = React.ComponentType<{ className?: string; filled?: boolean }>;

export type DuetChannel = {
  id: string;
  name: string;
  avatar: string;
  href?: string;
  /** Streaming now: a LIVE capsule. */
  live?: boolean;
  /** New uploads since the last visit: a small dot. */
  fresh?: boolean;
};

export type DuetView = "settings" | "help" | { title: string; render: () => React.ReactNode };

export type DuetItem = {
  id: string;
  label: string;
  icon: DuetIcon;
  /** Which side of the divider: the main destinations or the utilities below them. */
  group: "primary" | "secondary";
  href?: string;
  /** "New since your last visit": a dot on the row and on the dock icon, cleared once the list has been opened. */
  dot?: boolean;
  /** An optional count (shown as 99+ above 99). */
  badge?: number;
  /** Turns the row into an expandable list of channels. */
  channels?: DuetChannel[];
  /** The total behind "Show all (n)"; defaults to the number of channels. */
  channelsTotal?: number;
  channelsHref?: string;
  /** Pushes a view inside the panel instead of navigating. */
  view?: DuetView;
  /** Opens the sign-out confirm. */
  action?: "logout";
  /** Shown in the dock tooltips, e.g. "G H". */
  shortcut?: string;
  disabled?: boolean;
};

export type DuetAccountRef = { id: string; name: string; handle?: string; avatar: string };

export type DuetAccount = {
  /** Changing the id plays the switch (a circular wipe on the avatar, a roll on the name). */
  id?: string;
  name: string;
  handle?: string;
  avatar: string;
  plan?: string;
  renews?: string;
  href?: string;
  others?: DuetAccountRef[];
  purchasesHref?: string;
};

/** Every prop a link gets. Spread them all onto your router's link: `renderLink={(p) => <Link {...p} />}`. */
export type DuetLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children"> & {
  href: string;
  className: string;
  children: React.ReactNode;
  tabIndex: number;
  onClick: React.MouseEventHandler<HTMLAnchorElement>;
  "aria-current"?: "page";
  [key: `data-${string}`]: string | undefined;
};

export type DuetTint = "crimson" | "ocean" | "violet" | "graphite" | "clear" | (string & {});
export type DuetTheme = "dark" | "light" | "auto";
export type DuetLayout = "auto" | "desktop" | "mobile";

export type DuetSidebarProps = {
  brand: { name: string; mark?: React.ReactNode };
  items: DuetItem[];

  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;

  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;

  pinned?: boolean;
  defaultPinned?: boolean;
  onPinnedChange?: (pinned: boolean) => void;
  /** Unpinned only: choosing an item folds the panel once its tile has landed. Default true. */
  closeOnSelect?: boolean;

  account?: DuetAccount;
  onAccountSwitch?: (id: string) => void;
  onLogout?: () => void | Promise<void>;
  /** The body of the Settings view: build it from the exported primitives. */
  settings?: React.ReactNode;
  /** What the Help view's "About" shows, and where "Send feedback" goes. */
  help?: { about?: React.ReactNode; onFeedback?: (message: string) => void | Promise<void> };
  /** A search field in the panel. Off by default (the reference has none). */
  search?: false | { placeholder?: string; onSubmit?: (query: string) => void };

  theme?: DuetTheme;
  tint?: DuetTint;
  /** Window dots on both slabs. Default true. */
  chrome?: boolean;
  /** The light that crosses the gap when the panel opens. Default true. */
  bridge?: boolean;
  /** "auto" picks desktop, compact or mobile from the width of the sidebar's container. */
  layout?: DuetLayout;
  /** The edge the dock sits on, in reading direction (in RTL "left" is the right-hand edge). */
  side?: "left" | "right";
  /** Remembers pinned and the last value in localStorage under this key. */
  persistKey?: string;
  renderLink?: (props: DuetLinkProps) => React.ReactNode;
  labels?: Partial<DuetLabels>;
  /** A channel in an expanded list was chosen (its href, if any, is followed as usual). */
  onChannelSelect?: (channel: DuetChannel, item: DuetItem) => void;
  /** An item's "new" dot was seen (its list opened): clear `dot` in your data, set it again when there is news. */
  onDotSeen?: (id: string) => void;
  className?: string;
  style?: React.CSSProperties;
};

export type DuetSidebarHandle = {
  open(): void;
  close(): void;
  toggle(): void;
  pin(value?: boolean): void;
  focusSearch(): void;
};

export type DuetMode = "desktop" | "compact" | "mobile";
export type DuetEdge = "left" | "right";
