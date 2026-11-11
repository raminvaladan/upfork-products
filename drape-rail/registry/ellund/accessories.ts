// Written by scripts/photos/export.py from scripts/photos/catalogue.json and the pictures found in the
// source folder. Do not edit by hand: change the catalogue or the pictures and run the pipeline again.
// A piece with standIn shows another slot's pictures and data until its own pictures exist.
import type { Accessory } from "../hangline/types";

export const accessories: (Accessory & { standIn?: string })[] = [
  {
    "id": "a01",
    "slug": "pellow-bucket-hat",
    "href": "/pieces/pellow-bucket-hat",
    "name": "Pellow bucket hat",
    "price": 35,
    "currency": "EUR",
    "description": "Soft wide-wale corduroy with a stitched brim.",
    "photo": {
      "src": "/hangline/accessories/a01-top-960.webp",
      "srcSet": "/hangline/accessories/a01-top-480.webp 480w, /hangline/accessories/a01-top-960.webp 960w, /hangline/accessories/a01-top-1600.webp 1600w",
      "width": 1600,
      "height": 1600,
      "shadow": "/hangline/accessories/a01-shadow.webp",
      "alt": "Pellow bucket hat, from above"
    },
    "place": {"x": 0.2, "y": 0.3, "rotation": -8},
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a01-top-960.webp",
        "srcSet": "/hangline/accessories/a01-top-480.webp 480w, /hangline/accessories/a01-top-960.webp 960w, /hangline/accessories/a01-top-1600.webp 1600w",
        "width": 1600,
        "height": 1600,
        "alt": "Pellow bucket hat, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a01-close-960.webp",
        "srcSet": "/hangline/accessories/a01-close-480.webp 480w, /hangline/accessories/a01-close-960.webp 960w, /hangline/accessories/a01-close-1600.webp 1600w",
        "width": 1600,
        "height": 1600,
        "alt": "Pellow bucket hat, up close"
      }
    ],
    "variants": {"label": "Size", "options": [{"label": "S/M", "stock": 6}, {"label": "M/L", "stock": 4}]}
  },
  {
    "id": "a02",
    "slug": "linko-chunky-chain",
    "href": "/pieces/linko-chunky-chain",
    "name": "Linko chunky chain",
    "price": 45,
    "currency": "EUR",
    "description": "Heavy curb links in polished steel, with a plain clasp.",
    "photo": {
      "src": "/hangline/accessories/a02-top-784.webp",
      "srcSet": "/hangline/accessories/a02-top-480.webp 480w, /hangline/accessories/a02-top-784.webp 784w",
      "width": 784,
      "height": 784,
      "shadow": "/hangline/accessories/a02-shadow.webp",
      "alt": "Linko chunky chain, from above"
    },
    "place": {"x": 0.5, "y": 0.28, "rotation": 4},
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a02-top-784.webp",
        "srcSet": "/hangline/accessories/a02-top-480.webp 480w, /hangline/accessories/a02-top-784.webp 784w",
        "width": 784,
        "height": 784,
        "alt": "Linko chunky chain, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a02-close-960.webp",
        "srcSet": "/hangline/accessories/a02-close-480.webp 480w, /hangline/accessories/a02-close-960.webp 960w, /hangline/accessories/a02-close-1024.webp 1024w",
        "width": 1024,
        "height": 1024,
        "alt": "Linko chunky chain, up close"
      }
    ],
    "variants": {"label": "Length", "options": [{"label": "45 cm", "stock": 5}, {"label": "50 cm", "stock": 3}]}
  },
  {
    "id": "a03",
    "slug": "juxa-sling-bag",
    "href": "/pieces/juxa-sling-bag",
    "name": "Juxa sling bag",
    "price": 49,
    "currency": "EUR",
    "description": "A small nylon crossbody with one zip pocket and an adjustable strap.",
    "photo": {
      "src": "/hangline/accessories/a03-top-732.webp",
      "srcSet": "/hangline/accessories/a03-top-480.webp 480w, /hangline/accessories/a03-top-732.webp 732w",
      "width": 732,
      "height": 732,
      "shadow": "/hangline/accessories/a03-shadow.webp",
      "alt": "Juxa sling bag, from above"
    },
    "place": {"x": 0.8, "y": 0.32, "rotation": 6},
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a03-top-732.webp",
        "srcSet": "/hangline/accessories/a03-top-480.webp 480w, /hangline/accessories/a03-top-732.webp 732w",
        "width": 732,
        "height": 732,
        "alt": "Juxa sling bag, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a03-close-960.webp",
        "srcSet": "/hangline/accessories/a03-close-480.webp 480w, /hangline/accessories/a03-close-960.webp 960w, /hangline/accessories/a03-close-1024.webp 1024w",
        "width": 1024,
        "height": 1024,
        "alt": "Juxa sling bag, up close"
      }
    ]
  },
  {
    "id": "a04",
    "slug": "brimo-washed-cap",
    "href": "/pieces/brimo-washed-cap",
    "name": "Brimo washed cap",
    "price": 29,
    "currency": "EUR",
    "description": "Washed cotton twill with a curved brim and a plain back strap.",
    "photo": {
      "src": "/hangline/accessories/a04-top-768.webp",
      "srcSet": "/hangline/accessories/a04-top-480.webp 480w, /hangline/accessories/a04-top-768.webp 768w",
      "width": 768,
      "height": 768,
      "shadow": "/hangline/accessories/a04-shadow.webp",
      "alt": "Brimo washed cap, from above"
    },
    "place": {"x": 0.22, "y": 0.74, "rotation": 10},
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a04-top-768.webp",
        "srcSet": "/hangline/accessories/a04-top-480.webp 480w, /hangline/accessories/a04-top-768.webp 768w",
        "width": 768,
        "height": 768,
        "alt": "Brimo washed cap, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a04-close-960.webp",
        "srcSet": "/hangline/accessories/a04-close-480.webp 480w, /hangline/accessories/a04-close-960.webp 960w, /hangline/accessories/a04-close-1024.webp 1024w",
        "width": 1024,
        "height": 1024,
        "alt": "Brimo washed cap, up close"
      }
    ]
  },
  {
    "id": "a05",
    "slug": "tolva-sunglasses",
    "href": "/pieces/tolva-sunglasses",
    "name": "Tolva sunglasses",
    "price": 39,
    "currency": "EUR",
    "description": "Small oval frames in tortoiseshell acetate.",
    "photo": {
      "src": "/hangline/accessories/a05-top-960.webp",
      "srcSet": "/hangline/accessories/a05-top-480.webp 480w, /hangline/accessories/a05-top-960.webp 960w, /hangline/accessories/a05-top-1180.webp 1180w",
      "width": 1180,
      "height": 1180,
      "shadow": "/hangline/accessories/a05-shadow.webp",
      "alt": "Tolva sunglasses, from above"
    },
    "place": {"x": 0.5, "y": 0.72, "rotation": -4},
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a05-top-960.webp",
        "srcSet": "/hangline/accessories/a05-top-480.webp 480w, /hangline/accessories/a05-top-960.webp 960w, /hangline/accessories/a05-top-1180.webp 1180w",
        "width": 1180,
        "height": 1180,
        "alt": "Tolva sunglasses, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a05-close-960.webp",
        "srcSet": "/hangline/accessories/a05-close-480.webp 480w, /hangline/accessories/a05-close-960.webp 960w, /hangline/accessories/a05-close-1264.webp 1264w",
        "width": 1264,
        "height": 1264,
        "alt": "Tolva sunglasses, up close"
      }
    ]
  },
  {
    "id": "a06",
    "slug": "torvik-chunky-rings",
    "href": "/pieces/torvik-chunky-rings",
    "name": "Torvik chunky rings",
    "price": 29,
    "currency": "EUR",
    "description": "Three plain, heavy rings, polished silver-bright.",
    "photo": {
      "src": "/hangline/accessories/a06-top-960.webp",
      "srcSet": "/hangline/accessories/a06-top-480.webp 480w, /hangline/accessories/a06-top-960.webp 960w, /hangline/accessories/a06-top-1142.webp 1142w",
      "width": 1142,
      "height": 1142,
      "shadow": "/hangline/accessories/a06-shadow.webp",
      "alt": "Torvik chunky rings, from above"
    },
    "place": {"x": 0.78, "y": 0.76, "rotation": 12},
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a06-top-960.webp",
        "srcSet": "/hangline/accessories/a06-top-480.webp 480w, /hangline/accessories/a06-top-960.webp 960w, /hangline/accessories/a06-top-1142.webp 1142w",
        "width": 1142,
        "height": 1142,
        "alt": "Torvik chunky rings, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a06-close-960.webp",
        "srcSet": "/hangline/accessories/a06-close-480.webp 480w, /hangline/accessories/a06-close-960.webp 960w, /hangline/accessories/a06-close-1264.webp 1264w",
        "width": 1264,
        "height": 1264,
        "alt": "Torvik chunky rings, up close"
      }
    ],
    "variants": {
      "label": "Size",
      "options": [{"label": "52", "stock": 3}, {"label": "56", "stock": 4}, {"label": "60", "stock": 2}]
    }
  }
];
