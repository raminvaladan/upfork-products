// @upfork layout=full-page background=plain
import { MediaDesktop, MediaFolder, type MediaItem } from "../components/media-folder";

// Photos from Unsplash and clips from Pexels (free to use), two loops rendered for this component, music by
// HoliznaCC0 (CC0). Swap in your own: every item is plain data.
const myWorld: MediaItem[] = [
  {
    "kind": "image",
    "id": "brand-design",
    "title": "Brand Design",
    "src": "/media/brand-design-1600.webp",
    "srcSet": "/media/brand-design-640.webp 640w, /media/brand-design-1600.webp 1600w",
    "width": 1600,
    "height": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAADwAQCdASoQAAwAAsBMJZACdAEf9r/2koAA/uujF/MM6kPPg/WTVHr43Bnmorf66RFZhYUaSi5pB0rkKxAAAA==",
    "alt": "Loose sheets of lilac, butter-yellow, mint and white paper overlapping on a table"
  },
  {
    "kind": "video",
    "id": "my-world",
    "title": "My World.mp4",
    "src": "/media/my-world.mp4",
    "poster": "/media/my-world.webp",
    "width": 960,
    "height": 720,
    "blurDataURL": "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADQAQCdASoQAAwAAoBCJQBdgBi9ekQj4AD++xfW3ERx9yWxhkPADaYmRBZVKnBwuUrzcpCwEBVHw5rXiPLztWvKaZIAAA==",
    "alt": "A glowing iridescent orb in pastel pink, lilac and baby blue, slowly breathing in deep indigo space with drifting specks of light"
  },
  {
    "kind": "image",
    "id": "golden-hour",
    "title": "Golden Hour",
    "src": "/media/golden-hour-1600.webp",
    "srcSet": "/media/golden-hour-640.webp 640w, /media/golden-hour-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAADQBACdASoQABQAPtFUo0uoJKMhsAgBABoJYgCdMoRwH1/AWvnKxjdhuvpQ4l50IAD7BZ5lXQFqqUlHSGh92atnKK/2SBnxiDXWs1fEMm3GBRSb2CS73p6+Pxb+cewUAcH88s0UN/J3z/LwUueyGQpD0M9X0cDGPIAAAA==",
    "alt": "A woman with long curly hair in silhouette against a warm golden sunset glow"
  },
  {
    "kind": "image",
    "id": "flowers",
    "title": "Flowers",
    "src": "/media/flowers-1600.webp",
    "srcSet": "/media/flowers-640.webp 640w, /media/flowers-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/webp;base64,UklGRoIAAABXRUJQVlA4IHYAAADQAwCdASoQABQAPtFUo0uoJKMhsAgBABoJZACdAB6OxSzsSO3ntoAA/vHnO17aSDFieoRNNqR2fb+xe/4auz8s3dxphBACdYZfnkKgACDMlDyXWVQvaV3eLu1YTJ3+lVDdvFlQe/Hq7I+Z+n8f/oTj26O5IAAA",
    "alt": "Pale pink blossoms with yellow centres layered over a soft pink ground"
  },
  {
    "kind": "video",
    "id": "beach",
    "title": "Beach.mp4",
    "src": "/media/beach.mp4",
    "poster": "/media/beach.webp",
    "width": 960,
    "height": 540,
    "blurDataURL": "data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAADQAQCdASoQAAkAAsBMJYgCdAC2rBogAAD+u1B+v8Qw6MQm018CJRCdaVEqtVkn3FNIlNuKvs4vl6zsAAA=",
    "alt": "Aerial view of turquoise waves rolling onto a pale sandy beach"
  },
  {
    "kind": "image",
    "id": "peace",
    "title": "PEAAACE 🌸",
    "src": "/media/peace-1600.webp",
    "srcSet": "/media/peace-640.webp 640w, /media/peace-1600.webp 1600w",
    "width": 1600,
    "height": 1067,
    "blurDataURL": "data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADQAQCdASoQAAsAAsBMJQBOj+ACdO/AQAD+62CSB7ul8HXPJurCSAdiAYo8actKdox47QAA",
    "alt": "Pink-tinged clouds drifting across a pale blue sky"
  },
  {
    "kind": "video",
    "id": "slider-ui",
    "title": "Slider UI.mp4",
    "src": "/media/slider-ui.mp4",
    "poster": "/media/slider-ui.webp",
    "width": 960,
    "height": 600,
    "blurDataURL": "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAACwAQCdASoQAAoAAoBCJZA2wBDgCo4AAP70EKXToN/3CDpN+3IrMbWfqW5gAfc2gLY5Y5nUnBuEy1wA",
    "alt": "A frosted-glass control panel on a pastel lilac background: a pointer drags the Brightness, Volume and Warmth sliders, then taps the Evening preset to glide them back"
  },
  {
    "kind": "palette",
    "id": "colors",
    "title": "Colors 💜",
    "colors": [
      "#ffd1dc",
      "#ffb3c6",
      "#e0b0ff",
      "#b0c4ff",
      "#a0e7ff"
    ],
    "names": [
      "Blush",
      "Peony",
      "Lilac",
      "Periwinkle",
      "Sky"
    ]
  },
  {
    "kind": "image",
    "id": "mood",
    "title": "MOOD ✨",
    "src": "/media/mood-1600.webp",
    "srcSet": "/media/mood-640.webp 640w, /media/mood-1600.webp 1600w",
    "width": 1600,
    "height": 2000,
    "blurDataURL": "data:image/webp;base64,UklGRrQAAABXRUJQVlA4IKgAAADQBACdASoQABQAPtFUo0uoJKMhsAgBABoJbACdMoRwAc+9BvkoEskkk5bP9ea5gAD+3tpqUzeSKCmhGjxVIIQ9+7+t394Lyp3BwSawEJ8DZ2ctXvtZUqTB/9FU6s6r7ufmCUPgXuuPHfHhoa/NPnvZ5iLAuwyYmzNvgnTpji83qbKjkvQjpcgx3gwybM33LhwEQHOPWPDN/kVjc/o/8gZgb8G6rx74AAA=",
    "alt": "A long-haired dachshund wearing black cat-eye sunglasses against a yellow wall"
  },
  {
    "kind": "audio",
    "id": "ears",
    "title": "In My Ears Right Now",
    "src": "/media/track.mp3",
    "track": "One Night In France",
    "artist": "HoliznaCC0",
    "cover": "/media/cover-640.webp",
    "duration": 194.8
  },
  {
    "kind": "image",
    "id": "motion-design",
    "title": "Motion Design",
    "src": "/media/motion-design-1600.webp",
    "srcSet": "/media/motion-design-640.webp 640w, /media/motion-design-1600.webp 1600w",
    "width": 1600,
    "height": 1600,
    "blurDataURL": "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoQABAAAsBMJZgC7AEObyw4xaAA/vcQWE1+KOsDUfjz9gUyGRe9Oj9GNWxIKFrtH3oWbDZ3WntTLilLgvJlXGWb7xP2b3ImxEJQgAAA",
    "alt": "A fuzzy pink tennis ball floating in front of a soft pink background"
  },
  {
    "kind": "weather",
    "id": "glass",
    "title": "Glass Morphism",
    "location": "Lisbon",
    "date": "Sunday 12, Apr 2026",
    "tempC": 28,
    "feelsLikeC": 26,
    "condition": "sun",
    "today": 6,
    "days": [
      {
        "label": "Mon",
        "hiC": 24,
        "loC": 15,
        "condition": "cloud"
      },
      {
        "label": "Tue",
        "hiC": 22,
        "loC": 14,
        "condition": "rain"
      },
      {
        "label": "Wed",
        "hiC": 25,
        "loC": 15,
        "condition": "sun"
      },
      {
        "label": "Thu",
        "hiC": 27,
        "loC": 16,
        "condition": "sun"
      },
      {
        "label": "Fri",
        "hiC": 26,
        "loC": 17,
        "condition": "cloud"
      },
      {
        "label": "Sat",
        "hiC": 29,
        "loC": 18,
        "condition": "sun"
      },
      {
        "label": "Sun",
        "hiC": 28,
        "loC": 18,
        "condition": "sun"
      }
    ]
  }
];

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

export default function MediaFolderDemo() {
  return (
    <MediaDesktop theme="auto" height="100vh">
      <MediaFolder id="world" label="My World" items={myWorld} defaultOpen />
      <MediaFolder id="inspiration" label="Inspiration" items={inspiration} color="#f59e0b" icon="folder-photos" layout="ring" cell={{ col: -4, row: -2 }} />
    </MediaDesktop>
  );
}
