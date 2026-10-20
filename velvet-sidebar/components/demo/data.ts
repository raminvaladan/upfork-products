import {
  Clapperboard,
  Gamepad2,
  House,
  LogOut,
  Play,
  Plus,
  Settings,
  SquareStack,
  Star,
  Tv,
} from "lucide-react";
import type { VelvetNotification, VelvetProfile, VelvetSection } from "@/components/velvet-sidebar";

/**
 * Kinora's demo content. Every name here is made up: Kinora, its people and its shows are fictional, and any
 * likeness to a real service or title is a coincidence. Photos: Unsplash (see CREDITS.md), cut by scripts/photos.mjs.
 */

export type PicKind = "avatar" | "poster" | "thumb" | "wide" | "hero";
export const pic = (slug: string, kind: PicKind) => `/velvet/${slug}-${kind}.webp`;

export const profiles: VelvetProfile[] = [
  { id: "dorian", name: "Dorian", avatar: pic("dorian", "avatar") },
  { id: "mara", name: "Mara", avatar: pic("mara", "avatar") },
  { id: "theo", name: "Theo", avatar: pic("theo", "avatar"), locked: true },
  { id: "kids", name: "Kids", avatar: pic("kids", "avatar"), kids: true },
];

export type Show = { id: string; title: string; photo: string; meta: string; year: number; kind: "series" | "film" | "game"; progress?: number };

export const shows: Show[] = [
  { id: "meridian", title: "The Quiet Meridian", photo: "meridian", meta: "Drama · 2 seasons", year: 2026, kind: "series", progress: 0.62 },
  { id: "harbor", title: "Glass Harbor", photo: "glass-harbor", meta: "Thriller · Limited series", year: 2026, kind: "series", progress: 0.34 },
  { id: "static", title: "Northern Static", photo: "northern-static", meta: "Mystery · 3 seasons", year: 2025, kind: "series", progress: 0.81 },
  { id: "ember", title: "Ember Season", photo: "ember-season", meta: "Drama · Film", year: 2026, kind: "film" },
  { id: "tide", title: "Low Tide", photo: "low-tide", meta: "Romance · Film", year: 2025, kind: "film", progress: 0.18 },
  { id: "satellites", title: "Paper Satellites", photo: "paper-satellites", meta: "Sci-fi · 1 season", year: 2026, kind: "series" },
  { id: "corridor", title: "The Long Corridor", photo: "long-corridor", meta: "Psychological · Film", year: 2024, kind: "film" },
  { id: "saltwater", title: "Saltwater Hymns", photo: "saltwater", meta: "Documentary · 6 episodes", year: 2026, kind: "series" },
  { id: "neon", title: "Neon Ward", photo: "neon-ward", meta: "Crime · 2 seasons", year: 2025, kind: "series" },
  { id: "ashfall", title: "Ashfall", photo: "ashfall", meta: "Adventure · Film", year: 2026, kind: "film" },
  { id: "kestrel", title: "Kestrel", photo: "kestrel", meta: "Nature · Film", year: 2024, kind: "film" },
  { id: "chrome", title: "Dust & Chrome", photo: "dust-chrome", meta: "Road movie · Film", year: 2025, kind: "film" },
  { id: "orchard", title: "Orchard Hours", photo: "orchard", meta: "Family · 4 seasons", year: 2023, kind: "series" },
  { id: "sun", title: "Second Sun", photo: "second-sun", meta: "Sci-fi · Film", year: 2026, kind: "film" },
  { id: "arcade", title: "Afterglow Arcade", photo: "arcade", meta: "Game · Party", year: 2026, kind: "game" },
  { id: "pulse", title: "Pulse Runner", photo: "controller-glow", meta: "Game · Racing", year: 2025, kind: "game" },
];

export const show = (id: string) => shows.find((s) => s.id === id)!;

export const sections: VelvetSection[] = [
  {
    id: "menu",
    label: "Menu",
    items: [
      { id: "home", label: "Home", icon: House, shortcut: "G H" },
      {
        id: "continue",
        label: "Continue watching",
        icon: Play,
        chip: true,
        progress: 0.62,
        shortcut: "G C",
        preview: {
          kind: "resume",
          title: "The Quiet Meridian",
          meta: "S2 · E5 · 18 min left",
          image: pic("meridian", "thumb"),
          progress: 0.62,
        },
      },
      {
        id: "list",
        label: "My List",
        icon: Plus,
        chip: true,
        badge: 7,
        shortcut: "G L",
        preview: {
          kind: "stack",
          title: "My List",
          meta: "7 titles · 2 new",
          images: [pic("glass-harbor", "poster"), pic("paper-satellites", "poster"), pic("ember-season", "poster")],
        },
      },
      { id: "series", label: "Series", icon: Tv, shortcut: "G S" },
      { id: "movies", label: "Movies", icon: Clapperboard, shortcut: "G M" },
      { id: "games", label: "Games", icon: Gamepad2, shortcut: "G G" },
    ],
  },
  {
    id: "discovery",
    label: "Discovery",
    items: [
      { id: "releases", label: "Releases", icon: SquareStack, fresh: 3, shortcut: "G R" },
      { id: "popular", label: "Popular", icon: Star, chip: true, shortcut: "G P" },
    ],
  },
  {
    id: "general",
    label: "General",
    items: [
      { id: "settings", label: "Settings", icon: Settings, shortcut: "," },
      { id: "logout", label: "Log out", icon: LogOut, action: "logout" },
    ],
  },
];

export const baseNotifications: VelvetNotification[] = [
  {
    id: "n1",
    title: "New episode: The Quiet Meridian",
    body: "Season 2, episode 6 is ready to watch.",
    image: pic("meridian", "thumb"),
    time: "12 min ago",
    unread: true,
  },
  {
    id: "n2",
    title: "Your download is ready",
    body: "Glass Harbor · all 6 episodes, 2.4 GB.",
    image: pic("glass-harbor", "thumb"),
    time: "1 h ago",
    unread: true,
  },
  {
    id: "n3",
    title: "Leaving soon: Northern Static",
    body: "Finish season 3 before 1 November.",
    image: pic("northern-static", "thumb"),
    time: "Yesterday",
    unread: true,
  },
  {
    id: "n4",
    title: "Mara added 3 titles to your list",
    body: "Paper Satellites, Ember Season and Kestrel.",
    image: pic("paper-satellites", "thumb"),
    time: "2 days ago",
    unread: true,
  },
];

/** Extra notifications the demos can drop in, one per "Simulate notification". */
export const extraNotifications: Omit<VelvetNotification, "id">[] = [
  { title: "Trailer: Second Sun", body: "The first look is here, 2 min.", image: pic("second-sun", "thumb"), time: "Just now", unread: true },
  { title: "Saltwater Hymns is now streaming", body: "All 6 episodes, from the makers of Low Tide.", image: pic("saltwater", "thumb"), time: "Just now", unread: true },
  { title: "Neon Ward returns Friday", body: "Season 3 premieres at 9 PM.", image: pic("neon-ward", "thumb"), time: "Just now", unread: true },
  { title: "Theo is watching Kestrel", body: "Join the watch party?", image: pic("kestrel", "thumb"), time: "Just now", unread: true },
];

export const search = {
  recent: ["meridian", "harbor finale"],
  trending: ["Second Sun", "Neon Ward season 3", "Ashfall", "Saltwater Hymns"],
  titles: shows.map((s) => s.title),
};
