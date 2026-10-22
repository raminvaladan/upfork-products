/** Every string the sidebar shows or announces. Pass `labels` to translate or reword any of them. */
export type DuetLabels = {
  nav: string;
  dock: string;
  menu: string;
  menuTitle: string;
  openMenu: string;
  closeMenu: string;
  pin: string;
  unpin: string;
  closeDot: string;
  minimizeDot: string;
  pinDot: string;
  unpinDot: string;
  back: string;
  account: string;
  expand: string;
  collapse: string;
  showAll: (n: number) => string;
  live: string;
  fresh: string;
  newCount: (label: string, n: number) => string;
  freshShort: (n: number) => string;
  searchLabel: string;
  searchPlaceholder: (brand: string) => string;
  clearSearch: string;
  yourChannel: string;
  switchAccount: string;
  purchases: string;
  signOut: string;
  signOutTitle: (brand: string) => string;
  signOutBody: string;
  cancel: string;
  signingOut: string;
  signedOut: string;
  renews: (date: string) => string;
  menuOpened: string;
  menuClosed: string;
  menuPinned: string;
  menuUnpinned: string;
  switchedTo: (name: string) => string;
  newUploads: (n: number) => string;
  viewOpened: (title: string) => string;
  settings: string;
  help: string;
  noSettings: string;
  shortcuts: string;
  shortcutToggle: string;
  shortcutSearch: string;
  shortcutBack: string;
  shortcutMove: string;
  about: (brand: string) => string;
  feedback: string;
  feedbackPlaceholder: string;
  feedbackSend: string;
  feedbackThanks: string;
  dragToClose: string;
};

export const defaultLabels: DuetLabels = {
  nav: "Main",
  dock: "Dock",
  menu: "Menu",
  menuTitle: "Menu",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  pin: "Pin menu",
  unpin: "Unpin menu",
  closeDot: "Close",
  minimizeDot: "Minimise",
  pinDot: "Pin",
  unpinDot: "Unpin",
  back: "Back to menu",
  account: "Account",
  expand: "Show channels",
  collapse: "Hide channels",
  showAll: (n) => `Show all (${n})`,
  live: "Live",
  fresh: "New uploads",
  newCount: (label, n) => `${label} · ${n} new`,
  freshShort: (n) => `${n} new`,
  searchLabel: "Search",
  searchPlaceholder: (brand) => `Search ${brand}`,
  clearSearch: "Clear search",
  yourChannel: "Your channel",
  switchAccount: "Switch account",
  purchases: "Purchases & memberships",
  signOut: "Sign out",
  signOutTitle: (brand) => `Sign out of ${brand}?`,
  signOutBody: "You can sign back in at any time.",
  cancel: "Cancel",
  signingOut: "Signing out…",
  signedOut: "Signed out",
  renews: (date) => `Renews ${date}`,
  menuOpened: "Menu opened",
  menuClosed: "Menu closed",
  menuPinned: "Menu pinned",
  menuUnpinned: "Menu unpinned",
  switchedTo: (name) => `Switched to ${name}`,
  newUploads: (n) => `${n} new ${n === 1 ? "upload" : "uploads"} in Subscriptions`,
  viewOpened: (title) => title,
  settings: "Settings",
  help: "Help & info",
  noSettings: "Nothing to set here yet.",
  shortcuts: "Keyboard shortcuts",
  shortcutToggle: "Open or close the menu",
  shortcutSearch: "Search",
  shortcutBack: "Back, then close",
  shortcutMove: "Move between items and slabs",
  about: (brand) => `About ${brand}`,
  feedback: "Send feedback",
  feedbackPlaceholder: "What would make it better?",
  feedbackSend: "Send",
  feedbackThanks: "Thanks: we read every note.",
  dragToClose: "Drag down to close",
};
