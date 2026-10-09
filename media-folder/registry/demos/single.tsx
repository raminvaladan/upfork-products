// @upfork layout=full-page background=plain
import { MediaDesktop, MediaFolder, type MediaItem } from "../components/media-folder";

const inspiration: MediaItem[] = [
  {
    "kind": "image",
    "id": "arches",
    "title": "Arches",
    "src": "/media/arches-1600.webp",
    "srcSet": "/media/arches-640.webp 640w, /media/arches-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/webp;base64,UklGRpAAAABXRUJQVlA4IIQAAAAQBACdASoQABQAPtFUo0uoJKMhsAgBABoJbACdMoRwAB4HRV//coWQAAD+cSqD9ilUY9MnVETb6NYNZYaotFPzLLpQdFCEq0fc19eE1pkTrCKyIA3i8+SQXfkuumuMY20acY0iPxCwbM06yMceoU5K1NYkLLxRNzY7jspP0W2ATaBRgAA=",
    "alt": "Rows of pointed terracotta arches in the Tinmel Mosque, Morocco, with sunlight striping the floor"
  },
  {
    "kind": "image",
    "id": "ceramics",
    "title": "Ceramics",
    "src": "/media/ceramics-1600.webp",
    "srcSet": "/media/ceramics-640.webp 640w, /media/ceramics-1600.webp 1600w",
    "width": 1600,
    "height": 1600,
    "blurDataURL": "data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAABwAgCdASoQABAAAsBMJQBOgMXw4PcgKsHlm+wAAPwCRlL69bQ77IpPTvPa9b3l83oS70sdDRylWMltJuPH2dTLrwzXVzRfGHq8EcBiPaF5N6eCX32sOQ5wuciGFUHU4Y0/0GFnItw14DBMd10lIIw1upTdQuQAAAA=",
    "alt": "Handmade unglazed clay vases of different sizes grouped on a table in soft light"
  },
  {
    "kind": "video",
    "id": "sunlight",
    "title": "Sunlight.mp4",
    "src": "/media/sunlight.mp4",
    "poster": "/media/sunlight.webp",
    "width": 960,
    "height": 540,
    "blurDataURL": "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoQAAkAAsBMJagCdADxI586pQAA/u5O1ejmn8NFsiJp6tTLzu7YwgBanRQJ5iC6xT1GqmGIU0twa4GJzb9MX7sf4r9PPyft3Zq85dAA",
    "alt": "Palm-leaf shadows swaying slowly on a warm, sunlit wall"
  },
  {
    "kind": "image",
    "id": "dune",
    "title": "Dune",
    "src": "/media/dune-1600.webp",
    "srcSet": "/media/dune-640.webp 640w, /media/dune-1600.webp 1600w",
    "width": 1600,
    "height": 1067,
    "blurDataURL": "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAADwAQCdASoQAAsAAsBMJagCdAEO9UlVm2AA/rI9vsSr7MYiI9hsLdI1NR89jazLyM5OcR6GtaUzoMXln0hG4fX3k8loPHxdtASXtAAA",
    "alt": "Layered sand dunes catching warm, low sunlight"
  },
  {
    "kind": "note",
    "id": "notes",
    "title": "Field notes.txt",
    "paper": "yellow",
    "body": "Warm light, soft edges.\nTerracotta, sand, a little rust.\nLet the shadows do half the work."
  },
  {
    "kind": "link",
    "id": "upfork",
    "title": "More components like this",
    "url": "https://upfork.dev",
    "domain": "upfork.dev",
    "description": "React components, landing pages and tools, with live previews.",
    "preview": "/media/sunlit-room-640.webp"
  }
];

export default function MediaFolderSingle() {
  return (
    <MediaDesktop wallpaper={{ from: "#fdf3e7", to: "#f6e3cc" }} theme="light" height="100vh">
      <MediaFolder id="inspiration" label="Inspiration" items={inspiration} color="#f59e0b" icon="folder-photos" openOn="click" layout="ring" sound />
    </MediaDesktop>
  );
}
