import type { MediaItem } from "@/components/media-folder";
import { clips, photos, track, type Photo } from "./media";
import { renders } from "./videos";

const image = (id: string, title: string, p: Photo): MediaItem => ({ kind: "image", id, title, ...p });

/** The "My World" folder: a designer's moodboard of photos, loops, a palette, a song and the weather. */
export const myWorld: MediaItem[] = [
  image("brand-design", "Brand Design", photos["brand-design"]),
  { kind: "video", id: "my-world", title: "My World.mp4", ...renders["my-world"] },
  image("golden-hour", "Golden Hour", photos["golden-hour"]),
  image("flowers", "Flowers", photos.flowers),
  { kind: "video", id: "beach", title: "Beach.mp4", ...clips.beach },
  image("peace", "PEAAACE 🌸", photos.peace),
  { kind: "video", id: "slider-ui", title: "Slider UI.mp4", ...renders["slider-ui"] },
  {
    kind: "palette",
    id: "colors",
    title: "Colors 💜",
    colors: ["#ffd1dc", "#ffb3c6", "#e0b0ff", "#b0c4ff", "#a0e7ff"],
    names: ["Blush", "Peony", "Lilac", "Periwinkle", "Sky"],
  },
  image("mood", "MOOD ✨", photos.mood),
  {
    kind: "audio",
    id: "ears",
    title: "In My Ears Right Now",
    src: track.src,
    track: track.title,
    artist: track.artist,
    cover: photos.cover.src.replace("-1600", "-640"),
    duration: track.duration,
  },
  image("motion-design", "Motion Design", photos["motion-design"]),
  {
    kind: "weather",
    id: "glass",
    title: "Glass Morphism",
    location: "Lisbon",
    date: "Sunday 12, Apr 2026",
    tempC: 28,
    feelsLikeC: 26,
    condition: "sun",
    today: 6,
    days: [
      { label: "Mon", hiC: 24, loC: 15, condition: "cloud" },
      { label: "Tue", hiC: 22, loC: 14, condition: "rain" },
      { label: "Wed", hiC: 25, loC: 15, condition: "sun" },
      { label: "Thu", hiC: 27, loC: 16, condition: "sun" },
      { label: "Fri", hiC: 26, loC: 17, condition: "cloud" },
      { label: "Sat", hiC: 29, loC: 18, condition: "sun" },
      { label: "Sun", hiC: 28, loC: 18, condition: "sun" },
    ],
  },
];

/** A second, warmer folder: architecture, clay, sand, a note and a bookmark. */
export const inspiration: MediaItem[] = [
  image("arches", "Arches", photos.arches),
  image("ceramics", "Ceramics", photos.ceramics),
  { kind: "video", id: "sunlight", title: "Sunlight.mp4", ...clips.sunlight },
  image("dune", "Dune", photos.dune),
  {
    kind: "note",
    id: "notes",
    title: "Field notes.txt",
    paper: "yellow",
    body: "Warm light, soft edges.\nTerracotta, sand, a little rust.\nLet the shadows do half the work.",
  },
  {
    kind: "link",
    id: "upfork",
    title: "More components like this",
    url: "https://upfork.dev",
    domain: "upfork.dev",
    description: "React components, landing pages and tools, with live previews.",
    preview: photos["sunlit-room"].srcSet.split(" ")[0],
  },
];
