import type { ReactNode } from "react";

export type MediaItemWeatherCondition = "sun" | "cloud" | "rain" | "snow" | "storm";

export type ImageItem = {
  kind: "image";
  id: string;
  title: string;
  src: string;
  /** Optional `srcset` for plain <img> (ignored when you pass `renderImage`). */
  srcSet?: string;
  alt: string;
  width: number;
  height: number;
  blurDataURL?: string;
  href?: string;
};

export type VideoItem = {
  kind: "video";
  id: string;
  title: string;
  src: string;
  poster: string;
  alt: string;
  width: number;
  height: number;
  loop?: boolean;
  blurDataURL?: string;
};

export type AudioItem = {
  kind: "audio";
  id: string;
  title: string;
  src: string;
  track: string;
  artist?: string;
  cover: string;
  /** Seconds; shown before the file's metadata arrives. */
  duration?: number;
};

export type WeatherItem = {
  kind: "weather";
  id: string;
  title: string;
  location: string;
  tempC: number;
  condition: MediaItemWeatherCondition;
  feelsLikeC?: number;
  days?: { label: string; hiC: number; loC: number; condition: MediaItemWeatherCondition }[];
  /** Index into `days` of the day to highlight. Default 0. */
  today?: number;
  date?: string;
  /** Any CSS background for the card. Default: soft green hills. */
  bg?: string;
};

export type PaletteItem = { kind: "palette"; id: string; title: string; colors: string[]; names?: string[] };

export type NoteItem = { kind: "note"; id: string; title: string; body: string; paper?: "yellow" | "white" | "dark" };

export type LinkItem = {
  kind: "link";
  id: string;
  title: string;
  url: string;
  domain: string;
  preview?: string;
  description?: string;
};

export type CustomItem = {
  kind: "custom";
  id: string;
  title: string;
  width: number;
  height: number;
  render: () => ReactNode;
};

export type MediaItem =
  | ImageItem
  | VideoItem
  | AudioItem
  | WeatherItem
  | PaletteItem
  | NoteItem
  | LinkItem
  | CustomItem;

export type FolderLayout = "scatter" | "grid" | "ring";
export type Theme = "light" | "dark" | "auto";
export type FolderIconGlyph = "folder" | "folder-photos" | "folder-music" | "folder-code";

/** A grid cell counted from the centre cell of the desktop: { col: -2, row: 1 } is two left of centre, one below. */
export type DesktopCell = { col: number; row: number };

export type RenderImage = (p: { item: ImageItem; className: string; sizes: string }) => ReactNode;

export type MediaFolderProps = {
  id: string;
  label: string;
  items: MediaItem[];
  color?: string;
  icon?: FolderIconGlyph;
  peek?: number;
  openOn?: "double-click" | "click";
  layout?: FolderLayout;
  seed?: number;
  persistLayout?: boolean | string;
  sound?: boolean;
  theme?: Theme;
  /** Where the folder sits on the desktop's icon grid. Default: the centre cell (or the nearest free one). */
  cell?: DesktopCell;
  /** Open on first render (the folder still bursts open once the desktop is measured). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onItemOpen?: (item: MediaItem) => void;
  renderImage?: RenderImage;
  className?: string;
};

export type MediaFolderHandle = {
  open(): void;
  close(): void;
  toggle(): void;
  focus(itemId: string): void;
  tidy(): void;
};

export type MediaDesktopProps = {
  children: ReactNode;
  wallpaper?: string | { from: string; to: string } | "mesh";
  grid?: boolean;
  height?: string;
  theme?: Theme;
  /** Accessible name of the desktop region. Default "Desktop". */
  label?: string;
  className?: string;
};
