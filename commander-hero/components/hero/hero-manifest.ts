// Written by scripts/hero-frames (npm run hero:frames) from public/hero/manifest.json. Don't edit by hand:
// regenerate it from a new video instead (see README.md, "Regenerating the frames").
import type { HeroManifest } from "./engine/manifest";

export const heroManifest: HeroManifest = {
  "version": 1,
  "count": 90,
  "source": {
    "file": "VeniceAI_VNKf1LRZKhJrbA.0.mp4",
    "bytes": 34243436,
    "width": 1920,
    "height": 1080,
    "fps": 30,
    "frames": 300
  },
  "crop": {
    "x": 0.26197916666666665,
    "y": 0,
    "w": 0.7380208333333333,
    "h": 1,
    "feather": 0.05,
    "edges": {
      "left": true,
      "top": false,
      "right": false,
      "bottom": false
    }
  },
  "bg": "#2f4243",
  "direction": "up-to-down",
  "focal": {
    "x": 0.527,
    "y": 0.384
  },
  "head": {
    "left": 0.3,
    "right": 0.78
  },
  "neutralFrame": 36,
  "posterFrame": 31,
  "sets": {
    "desktop": {
      "path": "/hero/frames/desktop/",
      "width": 1600,
      "quality": 71,
      "crop": {
        "width": 1181,
        "height": 900
      },
      "bytes": 6144766
    },
    "mobile": {
      "path": "/hero/frames/mobile/",
      "width": 800,
      "quality": 67,
      "crop": {
        "width": 590,
        "height": 450
      },
      "bytes": 2175952
    }
  },
  "plates": {
    "path": "/hero/plates.webp",
    "cols": 10,
    "rows": 9,
    "tileWidth": 160,
    "tileHeight": 90,
    "gutter": 1,
    "width": 1620,
    "height": 828,
    "bytes": 94466
  },
  "posters": {
    "intro": "/hero/poster.webp",
    "neutral": "/hero/poster-neutral.webp",
    "width": 1600,
    "height": 900
  },
  "edges": {
    "intro": [
      "#404039",
      "#3f433d",
      "#394240",
      "#344041",
      "#303f41",
      "#2d3e40",
      "#2b3c40",
      "#293a3d",
      "#26373a",
      "#233436",
      "#1e3033",
      "#1a2c2f"
    ],
    "neutral": [
      "#44433b",
      "#44453f",
      "#3e4540",
      "#384342",
      "#314041",
      "#2f3e41",
      "#2b3d40",
      "#29393c",
      "#26373a",
      "#223436",
      "#1e3033",
      "#192b2f"
    ]
  },
  "blurDataURL": "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAACwAQCdASoQAAkAAsBMJQBOgBugeuIAAP7p1ayuiPdqTkRr0rbFaEMnhMuVzeakUmgMMCoFQAA="
};
