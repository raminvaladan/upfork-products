// Written by scripts/photos/export.py from scripts/photos/catalogue.json and the pictures found in the
// source folder. Do not edit by hand: change the catalogue or the pictures and run the pipeline again.
// A piece with standIn shows another slot's pictures and data until its own pictures exist.
import type { Garment } from "../hangline/types";

export const garments: (Garment & { standIn?: string })[] = [
  {
    "id": "g01",
    "slug": "lofta-cropped-puffer",
    "href": "/pieces/lofta-cropped-puffer",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      },
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 104, "length": 52, "sleeve": 60},
        {"size": "S", "chest": 110, "length": 54, "sleeve": 61},
        {"size": "M", "chest": 116, "length": 56, "sleeve": 62},
        {"size": "L", "chest": 122, "length": 58, "sleeve": 63},
        {"size": "XL", "chest": 128, "length": 60, "sleeve": 64}
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": ["a04", "a07"]
  },
  {
    "id": "g02",
    "slug": "brecken-varsity-jacket",
    "href": "/pieces/brecken-varsity-jacket",
    "name": "Brecken varsity jacket",
    "price": 189,
    "currency": "EUR",
    "description": "Felted wool body, smooth cream sleeves and striped ribbing, closed with plain snaps.",
    "material": "Wool blend body, polyurethane-coated cotton sleeves, rib-knit trims.",
    "care": "Dry clean only.",
    "colourways": [
      {
        "name": "Forest and cream",
        "swatch": "#1E3B2E",
        "photo": {
          "src": "/hangline/garments/g02-front-760.webp",
          "srcSet": "/hangline/garments/g02-front-480.webp 480w, /hangline/garments/g02-front-760.webp 760w",
          "width": 760,
          "height": 924,
          "hook": [0.5, 0.0022],
          "size": 1.0267,
          "shadow": {
            "near": "/hangline/garments/g02-shadow-near.webp",
            "far": "/hangline/garments/g02-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "40.2% 0.0%, 35.4% 6.0%, 25.8% 10.1%, 18.5% 14.1%, 15.1% 18.1%, 13.4% 22.1%, 12.0% 26.1%, 10.8% 30.1%, 9.6% 34.1%, 8.4% 38.2%, 7.5% 42.3%, 6.7% 46.3%, 5.8% 50.3%, 5.2% 54.3%, 4.6% 58.3%, 4.1% 62.4%, 3.7% 66.4%, 3.5% 70.4%, 3.3% 74.4%, 3.1% 78.4%, 3.1% 82.4%, 3.0% 86.5%, 3.9% 90.5%, 4.1% 97.5%, 94.5% 97.5%, 94.9% 90.5%, 95.9% 86.5%, 96.1% 82.4%, 96.1% 78.4%, 96.1% 74.4%, 95.9% 70.4%, 95.7% 66.4%, 95.4% 62.4%, 95.0% 58.3%, 94.4% 54.3%, 93.7% 50.3%, 93.0% 46.3%, 92.1% 42.3%, 91.2% 38.2%, 90.1% 34.1%, 89.0% 30.1%, 87.8% 26.1%, 86.3% 22.1%, 84.6% 18.1%, 81.5% 14.1%, 74.0% 10.1%, 64.5% 6.0%, 59.6% 0.0%",
          "alt": "Brecken varsity jacket in forest and cream, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g02-worn-668.webp",
            "srcSet": "/hangline/garments/g02-worn-480.webp 480w, /hangline/garments/g02-worn-668.webp 668w",
            "width": 668,
            "height": 1072,
            "alt": "Brecken varsity jacket in forest and cream, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g02-back-760.webp",
            "srcSet": "/hangline/garments/g02-back-480.webp 480w, /hangline/garments/g02-back-760.webp 760w",
            "width": 760,
            "height": 924,
            "alt": "Brecken varsity jacket in forest and cream, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g02-close-960.webp",
            "srcSet": "/hangline/garments/g02-close-480.webp 480w, /hangline/garments/g02-close-960.webp 960w, /hangline/garments/g02-close-1024.webp 1024w",
            "width": 1024,
            "height": 1024,
            "alt": "Brecken varsity jacket in forest and cream, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 2},
          {"label": "S", "stock": 5},
          {"label": "M", "stock": 7},
          {"label": "L", "stock": 0},
          {"label": "XL", "stock": 1}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 100, "length": 64, "sleeve": 61},
        {"size": "S", "chest": 106, "length": 66, "sleeve": 62},
        {"size": "M", "chest": 112, "length": 68, "sleeve": 63},
        {"size": "L", "chest": 118, "length": 70, "sleeve": 64},
        {"size": "XL", "chest": 124, "length": 72, "sleeve": 65}
      ],
      "fitNote": "True to size, with room for a hoodie underneath."
    },
    "wearWith": ["a04", "a02"]
  },
  {
    "id": "g03",
    "slug": "dunmo-boxy-leather-jacket",
    "href": "/pieces/dunmo-boxy-leather-jacket",
    "name": "Dunmo boxy leather jacket",
    "price": 249,
    "currency": "EUR",
    "description": "A short, square cut in soft leather, with a wide collar and two flap pockets.",
    "material": "Lamb leather, cotton lining.",
    "care": "Specialist leather clean only.",
    "colourways": [
      {
        "name": "Chocolate",
        "swatch": "#4A3226",
        "photo": {
          "src": "/hangline/garments/g03-front-722.webp",
          "srcSet": "/hangline/garments/g03-front-480.webp 480w, /hangline/garments/g03-front-722.webp 722w",
          "width": 722,
          "height": 856,
          "hook": [0.5, 0.0023],
          "size": 0.9511,
          "shadow": {
            "near": "/hangline/garments/g03-shadow-near.webp",
            "far": "/hangline/garments/g03-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "39.2% 0.0%, 34.0% 6.1%, 26.8% 10.2%, 19.3% 14.1%, 16.3% 18.2%, 14.3% 22.2%, 12.9% 26.2%, 11.8% 30.3%, 11.0% 34.2%, 10.0% 38.3%, 9.2% 42.3%, 8.4% 46.3%, 7.7% 50.4%, 7.1% 54.3%, 6.4% 58.4%, 5.9% 62.4%, 5.4% 66.4%, 4.9% 70.4%, 4.5% 74.4%, 4.2% 78.4%, 3.8% 82.4%, 3.4% 86.4%, 3.2% 90.5%, 2.8% 97.5%, 96.1% 97.5%, 95.9% 90.5%, 95.8% 86.4%, 95.7% 82.4%, 95.4% 78.4%, 95.2% 74.4%, 95.0% 70.4%, 94.6% 66.4%, 94.1% 62.4%, 93.6% 58.4%, 93.0% 54.3%, 92.3% 50.4%, 91.6% 46.3%, 90.8% 42.3%, 90.1% 38.3%, 89.2% 34.2%, 88.2% 30.3%, 87.1% 26.2%, 85.8% 22.2%, 83.7% 18.2%, 80.7% 14.1%, 73.2% 10.2%, 66.0% 6.1%, 60.9% 0.0%",
          "alt": "Dunmo boxy leather jacket in chocolate, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g03-worn-714.webp",
            "srcSet": "/hangline/garments/g03-worn-480.webp 480w, /hangline/garments/g03-worn-714.webp 714w",
            "width": 714,
            "height": 1089,
            "alt": "Dunmo boxy leather jacket in chocolate, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g03-back-722.webp",
            "srcSet": "/hangline/garments/g03-back-480.webp 480w, /hangline/garments/g03-back-722.webp 722w",
            "width": 722,
            "height": 856,
            "alt": "Dunmo boxy leather jacket in chocolate, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g03-close-784.webp",
            "srcSet": "/hangline/garments/g03-close-480.webp 480w, /hangline/garments/g03-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Dunmo boxy leather jacket in chocolate, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 1},
          {"label": "S", "stock": 3},
          {"label": "M", "stock": 4},
          {"label": "L", "stock": 2},
          {"label": "XL", "stock": 0}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 104, "length": 52, "sleeve": 60},
        {"size": "S", "chest": 110, "length": 54, "sleeve": 61},
        {"size": "M", "chest": 116, "length": 56, "sleeve": 62},
        {"size": "L", "chest": 122, "length": 58, "sleeve": 63},
        {"size": "XL", "chest": 128, "length": 60, "sleeve": 64}
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": ["a02", "a03"]
  },
  {
    "id": "g04",
    "slug": "fadel-oversized-denim-jacket",
    "href": "/pieces/fadel-oversized-denim-jacket",
    "name": "Fadel oversized denim jacket",
    "price": 119,
    "currency": "EUR",
    "description": "Light vintage wash, cut big through the body with a dropped shoulder.",
    "material": "100% cotton denim, 12 oz.",
    "care": "Machine wash cold, inside out.",
    "colourways": [
      {
        "name": "Light vintage",
        "swatch": "#9DB9D6",
        "photo": {
          "src": "/hangline/garments/g04-front-750.webp",
          "srcSet": "/hangline/garments/g04-front-480.webp 480w, /hangline/garments/g04-front-750.webp 750w",
          "width": 750,
          "height": 903,
          "hook": [0.5, 0.0022],
          "size": 1.0033,
          "shadow": {
            "near": "/hangline/garments/g04-shadow-near.webp",
            "far": "/hangline/garments/g04-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "39.5% 0.0%, 35.1% 6.0%, 26.9% 10.1%, 19.1% 14.1%, 16.5% 18.1%, 14.4% 22.1%, 13.3% 26.1%, 11.9% 30.2%, 11.3% 34.2%, 10.4% 38.2%, 9.6% 42.2%, 8.8% 46.3%, 8.1% 50.3%, 7.3% 54.3%, 6.8% 58.4%, 6.1% 62.3%, 5.6% 66.4%, 5.1% 70.4%, 4.5% 74.4%, 4.1% 78.5%, 3.7% 82.5%, 3.5% 86.5%, 3.2% 90.5%, 3.1% 97.6%, 96.4% 97.6%, 96.3% 90.5%, 96.0% 86.5%, 95.9% 82.5%, 95.6% 78.5%, 95.3% 74.4%, 94.8% 70.4%, 94.4% 66.4%, 93.9% 62.3%, 93.2% 58.4%, 92.5% 54.3%, 91.9% 50.3%, 91.2% 46.3%, 90.4% 42.2%, 89.5% 38.2%, 88.5% 34.2%, 87.6% 30.2%, 86.5% 26.1%, 85.2% 22.1%, 83.2% 18.1%, 80.5% 14.1%, 72.8% 10.1%, 65.1% 6.0%, 60.4% 0.0%",
          "alt": "Fadel oversized denim jacket in light vintage, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g04-worn-675.webp",
            "srcSet": "/hangline/garments/g04-worn-480.webp 480w, /hangline/garments/g04-worn-675.webp 675w",
            "width": 675,
            "height": 1080,
            "alt": "Fadel oversized denim jacket in light vintage, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g04-back-750.webp",
            "srcSet": "/hangline/garments/g04-back-480.webp 480w, /hangline/garments/g04-back-750.webp 750w",
            "width": 750,
            "height": 903,
            "alt": "Fadel oversized denim jacket in light vintage, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g04-close-784.webp",
            "srcSet": "/hangline/garments/g04-close-480.webp 480w, /hangline/garments/g04-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Fadel oversized denim jacket in light vintage, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 4},
          {"label": "S", "stock": 0},
          {"label": "M", "stock": 6},
          {"label": "L", "stock": 5},
          {"label": "XL", "stock": 3}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 116, "length": 66, "sleeve": 56},
        {"size": "S", "chest": 122, "length": 68, "sleeve": 57},
        {"size": "M", "chest": 128, "length": 70, "sleeve": 58},
        {"size": "L", "chest": 134, "length": 72, "sleeve": 59},
        {"size": "XL", "chest": 140, "length": 74, "sleeve": 60}
      ],
      "fitNote": "Cut big on purpose: size down one for a regular fit."
    },
    "wearWith": ["a01", "a03"]
  },
  {
    "id": "g05",
    "slug": "lofta-cropped-puffer-2",
    "href": "/pieces/lofta-cropped-puffer-2",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      },
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 104, "length": 52, "sleeve": 60},
        {"size": "S", "chest": 110, "length": 54, "sleeve": 61},
        {"size": "M", "chest": 116, "length": 56, "sleeve": 62},
        {"size": "L", "chest": 122, "length": 58, "sleeve": 63},
        {"size": "XL", "chest": 128, "length": 60, "sleeve": 64}
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": ["a04", "a07"],
    "standIn": "g01"
  },
  {
    "id": "g06",
    "slug": "brecken-varsity-jacket-2",
    "href": "/pieces/brecken-varsity-jacket-2",
    "name": "Brecken varsity jacket",
    "price": 189,
    "currency": "EUR",
    "description": "Felted wool body, smooth cream sleeves and striped ribbing, closed with plain snaps.",
    "material": "Wool blend body, polyurethane-coated cotton sleeves, rib-knit trims.",
    "care": "Dry clean only.",
    "colourways": [
      {
        "name": "Forest and cream",
        "swatch": "#1E3B2E",
        "photo": {
          "src": "/hangline/garments/g02-front-760.webp",
          "srcSet": "/hangline/garments/g02-front-480.webp 480w, /hangline/garments/g02-front-760.webp 760w",
          "width": 760,
          "height": 924,
          "hook": [0.5, 0.0022],
          "size": 1.0267,
          "shadow": {
            "near": "/hangline/garments/g02-shadow-near.webp",
            "far": "/hangline/garments/g02-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "40.2% 0.0%, 35.4% 6.0%, 25.8% 10.1%, 18.5% 14.1%, 15.1% 18.1%, 13.4% 22.1%, 12.0% 26.1%, 10.8% 30.1%, 9.6% 34.1%, 8.4% 38.2%, 7.5% 42.3%, 6.7% 46.3%, 5.8% 50.3%, 5.2% 54.3%, 4.6% 58.3%, 4.1% 62.4%, 3.7% 66.4%, 3.5% 70.4%, 3.3% 74.4%, 3.1% 78.4%, 3.1% 82.4%, 3.0% 86.5%, 3.9% 90.5%, 4.1% 97.5%, 94.5% 97.5%, 94.9% 90.5%, 95.9% 86.5%, 96.1% 82.4%, 96.1% 78.4%, 96.1% 74.4%, 95.9% 70.4%, 95.7% 66.4%, 95.4% 62.4%, 95.0% 58.3%, 94.4% 54.3%, 93.7% 50.3%, 93.0% 46.3%, 92.1% 42.3%, 91.2% 38.2%, 90.1% 34.1%, 89.0% 30.1%, 87.8% 26.1%, 86.3% 22.1%, 84.6% 18.1%, 81.5% 14.1%, 74.0% 10.1%, 64.5% 6.0%, 59.6% 0.0%",
          "alt": "Brecken varsity jacket in forest and cream, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g02-worn-668.webp",
            "srcSet": "/hangline/garments/g02-worn-480.webp 480w, /hangline/garments/g02-worn-668.webp 668w",
            "width": 668,
            "height": 1072,
            "alt": "Brecken varsity jacket in forest and cream, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g02-back-760.webp",
            "srcSet": "/hangline/garments/g02-back-480.webp 480w, /hangline/garments/g02-back-760.webp 760w",
            "width": 760,
            "height": 924,
            "alt": "Brecken varsity jacket in forest and cream, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g02-close-960.webp",
            "srcSet": "/hangline/garments/g02-close-480.webp 480w, /hangline/garments/g02-close-960.webp 960w, /hangline/garments/g02-close-1024.webp 1024w",
            "width": 1024,
            "height": 1024,
            "alt": "Brecken varsity jacket in forest and cream, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 2},
          {"label": "S", "stock": 5},
          {"label": "M", "stock": 7},
          {"label": "L", "stock": 0},
          {"label": "XL", "stock": 1}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 100, "length": 64, "sleeve": 61},
        {"size": "S", "chest": 106, "length": 66, "sleeve": 62},
        {"size": "M", "chest": 112, "length": 68, "sleeve": 63},
        {"size": "L", "chest": 118, "length": 70, "sleeve": 64},
        {"size": "XL", "chest": 124, "length": 72, "sleeve": 65}
      ],
      "fitNote": "True to size, with room for a hoodie underneath."
    },
    "wearWith": ["a04", "a02"],
    "standIn": "g02"
  },
  {
    "id": "g07",
    "slug": "dunmo-boxy-leather-jacket-2",
    "href": "/pieces/dunmo-boxy-leather-jacket-2",
    "name": "Dunmo boxy leather jacket",
    "price": 249,
    "currency": "EUR",
    "description": "A short, square cut in soft leather, with a wide collar and two flap pockets.",
    "material": "Lamb leather, cotton lining.",
    "care": "Specialist leather clean only.",
    "colourways": [
      {
        "name": "Chocolate",
        "swatch": "#4A3226",
        "photo": {
          "src": "/hangline/garments/g03-front-722.webp",
          "srcSet": "/hangline/garments/g03-front-480.webp 480w, /hangline/garments/g03-front-722.webp 722w",
          "width": 722,
          "height": 856,
          "hook": [0.5, 0.0023],
          "size": 0.9511,
          "shadow": {
            "near": "/hangline/garments/g03-shadow-near.webp",
            "far": "/hangline/garments/g03-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "39.2% 0.0%, 34.0% 6.1%, 26.8% 10.2%, 19.3% 14.1%, 16.3% 18.2%, 14.3% 22.2%, 12.9% 26.2%, 11.8% 30.3%, 11.0% 34.2%, 10.0% 38.3%, 9.2% 42.3%, 8.4% 46.3%, 7.7% 50.4%, 7.1% 54.3%, 6.4% 58.4%, 5.9% 62.4%, 5.4% 66.4%, 4.9% 70.4%, 4.5% 74.4%, 4.2% 78.4%, 3.8% 82.4%, 3.4% 86.4%, 3.2% 90.5%, 2.8% 97.5%, 96.1% 97.5%, 95.9% 90.5%, 95.8% 86.4%, 95.7% 82.4%, 95.4% 78.4%, 95.2% 74.4%, 95.0% 70.4%, 94.6% 66.4%, 94.1% 62.4%, 93.6% 58.4%, 93.0% 54.3%, 92.3% 50.4%, 91.6% 46.3%, 90.8% 42.3%, 90.1% 38.3%, 89.2% 34.2%, 88.2% 30.3%, 87.1% 26.2%, 85.8% 22.2%, 83.7% 18.2%, 80.7% 14.1%, 73.2% 10.2%, 66.0% 6.1%, 60.9% 0.0%",
          "alt": "Dunmo boxy leather jacket in chocolate, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g03-worn-714.webp",
            "srcSet": "/hangline/garments/g03-worn-480.webp 480w, /hangline/garments/g03-worn-714.webp 714w",
            "width": 714,
            "height": 1089,
            "alt": "Dunmo boxy leather jacket in chocolate, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g03-back-722.webp",
            "srcSet": "/hangline/garments/g03-back-480.webp 480w, /hangline/garments/g03-back-722.webp 722w",
            "width": 722,
            "height": 856,
            "alt": "Dunmo boxy leather jacket in chocolate, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g03-close-784.webp",
            "srcSet": "/hangline/garments/g03-close-480.webp 480w, /hangline/garments/g03-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Dunmo boxy leather jacket in chocolate, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 1},
          {"label": "S", "stock": 3},
          {"label": "M", "stock": 4},
          {"label": "L", "stock": 2},
          {"label": "XL", "stock": 0}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 104, "length": 52, "sleeve": 60},
        {"size": "S", "chest": 110, "length": 54, "sleeve": 61},
        {"size": "M", "chest": 116, "length": 56, "sleeve": 62},
        {"size": "L", "chest": 122, "length": 58, "sleeve": 63},
        {"size": "XL", "chest": 128, "length": 60, "sleeve": 64}
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": ["a02", "a03"],
    "standIn": "g03"
  },
  {
    "id": "g08",
    "slug": "lofta-cropped-puffer-3",
    "href": "/pieces/lofta-cropped-puffer-3",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      },
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 104, "length": 52, "sleeve": 60},
        {"size": "S", "chest": 110, "length": 54, "sleeve": 61},
        {"size": "M", "chest": 116, "length": 56, "sleeve": 62},
        {"size": "L", "chest": 122, "length": 58, "sleeve": 63},
        {"size": "XL", "chest": 128, "length": 60, "sleeve": 64}
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": ["a04", "a07"],
    "standIn": "g01"
  },
  {
    "id": "g09",
    "slug": "fadel-oversized-denim-jacket-2",
    "href": "/pieces/fadel-oversized-denim-jacket-2",
    "name": "Fadel oversized denim jacket",
    "price": 119,
    "currency": "EUR",
    "description": "Light vintage wash, cut big through the body with a dropped shoulder.",
    "material": "100% cotton denim, 12 oz.",
    "care": "Machine wash cold, inside out.",
    "colourways": [
      {
        "name": "Light vintage",
        "swatch": "#9DB9D6",
        "photo": {
          "src": "/hangline/garments/g04-front-750.webp",
          "srcSet": "/hangline/garments/g04-front-480.webp 480w, /hangline/garments/g04-front-750.webp 750w",
          "width": 750,
          "height": 903,
          "hook": [0.5, 0.0022],
          "size": 1.0033,
          "shadow": {
            "near": "/hangline/garments/g04-shadow-near.webp",
            "far": "/hangline/garments/g04-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "39.5% 0.0%, 35.1% 6.0%, 26.9% 10.1%, 19.1% 14.1%, 16.5% 18.1%, 14.4% 22.1%, 13.3% 26.1%, 11.9% 30.2%, 11.3% 34.2%, 10.4% 38.2%, 9.6% 42.2%, 8.8% 46.3%, 8.1% 50.3%, 7.3% 54.3%, 6.8% 58.4%, 6.1% 62.3%, 5.6% 66.4%, 5.1% 70.4%, 4.5% 74.4%, 4.1% 78.5%, 3.7% 82.5%, 3.5% 86.5%, 3.2% 90.5%, 3.1% 97.6%, 96.4% 97.6%, 96.3% 90.5%, 96.0% 86.5%, 95.9% 82.5%, 95.6% 78.5%, 95.3% 74.4%, 94.8% 70.4%, 94.4% 66.4%, 93.9% 62.3%, 93.2% 58.4%, 92.5% 54.3%, 91.9% 50.3%, 91.2% 46.3%, 90.4% 42.2%, 89.5% 38.2%, 88.5% 34.2%, 87.6% 30.2%, 86.5% 26.1%, 85.2% 22.1%, 83.2% 18.1%, 80.5% 14.1%, 72.8% 10.1%, 65.1% 6.0%, 60.4% 0.0%",
          "alt": "Fadel oversized denim jacket in light vintage, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g04-worn-675.webp",
            "srcSet": "/hangline/garments/g04-worn-480.webp 480w, /hangline/garments/g04-worn-675.webp 675w",
            "width": 675,
            "height": 1080,
            "alt": "Fadel oversized denim jacket in light vintage, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g04-back-750.webp",
            "srcSet": "/hangline/garments/g04-back-480.webp 480w, /hangline/garments/g04-back-750.webp 750w",
            "width": 750,
            "height": 903,
            "alt": "Fadel oversized denim jacket in light vintage, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g04-close-784.webp",
            "srcSet": "/hangline/garments/g04-close-480.webp 480w, /hangline/garments/g04-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Fadel oversized denim jacket in light vintage, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 4},
          {"label": "S", "stock": 0},
          {"label": "M", "stock": 6},
          {"label": "L", "stock": 5},
          {"label": "XL", "stock": 3}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 116, "length": 66, "sleeve": 56},
        {"size": "S", "chest": 122, "length": 68, "sleeve": 57},
        {"size": "M", "chest": 128, "length": 70, "sleeve": 58},
        {"size": "L", "chest": 134, "length": 72, "sleeve": 59},
        {"size": "XL", "chest": 140, "length": 74, "sleeve": 60}
      ],
      "fitNote": "Cut big on purpose: size down one for a regular fit."
    },
    "wearWith": ["a01", "a03"],
    "standIn": "g04"
  },
  {
    "id": "g10",
    "slug": "brecken-varsity-jacket-3",
    "href": "/pieces/brecken-varsity-jacket-3",
    "name": "Brecken varsity jacket",
    "price": 189,
    "currency": "EUR",
    "description": "Felted wool body, smooth cream sleeves and striped ribbing, closed with plain snaps.",
    "material": "Wool blend body, polyurethane-coated cotton sleeves, rib-knit trims.",
    "care": "Dry clean only.",
    "colourways": [
      {
        "name": "Forest and cream",
        "swatch": "#1E3B2E",
        "photo": {
          "src": "/hangline/garments/g02-front-760.webp",
          "srcSet": "/hangline/garments/g02-front-480.webp 480w, /hangline/garments/g02-front-760.webp 760w",
          "width": 760,
          "height": 924,
          "hook": [0.5, 0.0022],
          "size": 1.0267,
          "shadow": {
            "near": "/hangline/garments/g02-shadow-near.webp",
            "far": "/hangline/garments/g02-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "40.2% 0.0%, 35.4% 6.0%, 25.8% 10.1%, 18.5% 14.1%, 15.1% 18.1%, 13.4% 22.1%, 12.0% 26.1%, 10.8% 30.1%, 9.6% 34.1%, 8.4% 38.2%, 7.5% 42.3%, 6.7% 46.3%, 5.8% 50.3%, 5.2% 54.3%, 4.6% 58.3%, 4.1% 62.4%, 3.7% 66.4%, 3.5% 70.4%, 3.3% 74.4%, 3.1% 78.4%, 3.1% 82.4%, 3.0% 86.5%, 3.9% 90.5%, 4.1% 97.5%, 94.5% 97.5%, 94.9% 90.5%, 95.9% 86.5%, 96.1% 82.4%, 96.1% 78.4%, 96.1% 74.4%, 95.9% 70.4%, 95.7% 66.4%, 95.4% 62.4%, 95.0% 58.3%, 94.4% 54.3%, 93.7% 50.3%, 93.0% 46.3%, 92.1% 42.3%, 91.2% 38.2%, 90.1% 34.1%, 89.0% 30.1%, 87.8% 26.1%, 86.3% 22.1%, 84.6% 18.1%, 81.5% 14.1%, 74.0% 10.1%, 64.5% 6.0%, 59.6% 0.0%",
          "alt": "Brecken varsity jacket in forest and cream, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g02-worn-668.webp",
            "srcSet": "/hangline/garments/g02-worn-480.webp 480w, /hangline/garments/g02-worn-668.webp 668w",
            "width": 668,
            "height": 1072,
            "alt": "Brecken varsity jacket in forest and cream, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g02-back-760.webp",
            "srcSet": "/hangline/garments/g02-back-480.webp 480w, /hangline/garments/g02-back-760.webp 760w",
            "width": 760,
            "height": 924,
            "alt": "Brecken varsity jacket in forest and cream, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g02-close-960.webp",
            "srcSet": "/hangline/garments/g02-close-480.webp 480w, /hangline/garments/g02-close-960.webp 960w, /hangline/garments/g02-close-1024.webp 1024w",
            "width": 1024,
            "height": 1024,
            "alt": "Brecken varsity jacket in forest and cream, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 2},
          {"label": "S", "stock": 5},
          {"label": "M", "stock": 7},
          {"label": "L", "stock": 0},
          {"label": "XL", "stock": 1}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 100, "length": 64, "sleeve": 61},
        {"size": "S", "chest": 106, "length": 66, "sleeve": 62},
        {"size": "M", "chest": 112, "length": 68, "sleeve": 63},
        {"size": "L", "chest": 118, "length": 70, "sleeve": 64},
        {"size": "XL", "chest": 124, "length": 72, "sleeve": 65}
      ],
      "fitNote": "True to size, with room for a hoodie underneath."
    },
    "wearWith": ["a04", "a02"],
    "standIn": "g02"
  },
  {
    "id": "g11",
    "slug": "lofta-cropped-puffer-4",
    "href": "/pieces/lofta-cropped-puffer-4",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      },
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 104, "length": 52, "sleeve": 60},
        {"size": "S", "chest": 110, "length": 54, "sleeve": 61},
        {"size": "M", "chest": 116, "length": 56, "sleeve": 62},
        {"size": "L", "chest": 122, "length": 58, "sleeve": 63},
        {"size": "XL", "chest": 128, "length": 60, "sleeve": 64}
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": ["a04", "a07"],
    "standIn": "g01"
  },
  {
    "id": "g12",
    "slug": "dunmo-boxy-leather-jacket-3",
    "href": "/pieces/dunmo-boxy-leather-jacket-3",
    "name": "Dunmo boxy leather jacket",
    "price": 249,
    "currency": "EUR",
    "description": "A short, square cut in soft leather, with a wide collar and two flap pockets.",
    "material": "Lamb leather, cotton lining.",
    "care": "Specialist leather clean only.",
    "colourways": [
      {
        "name": "Chocolate",
        "swatch": "#4A3226",
        "photo": {
          "src": "/hangline/garments/g03-front-722.webp",
          "srcSet": "/hangline/garments/g03-front-480.webp 480w, /hangline/garments/g03-front-722.webp 722w",
          "width": 722,
          "height": 856,
          "hook": [0.5, 0.0023],
          "size": 0.9511,
          "shadow": {
            "near": "/hangline/garments/g03-shadow-near.webp",
            "far": "/hangline/garments/g03-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "39.2% 0.0%, 34.0% 6.1%, 26.8% 10.2%, 19.3% 14.1%, 16.3% 18.2%, 14.3% 22.2%, 12.9% 26.2%, 11.8% 30.3%, 11.0% 34.2%, 10.0% 38.3%, 9.2% 42.3%, 8.4% 46.3%, 7.7% 50.4%, 7.1% 54.3%, 6.4% 58.4%, 5.9% 62.4%, 5.4% 66.4%, 4.9% 70.4%, 4.5% 74.4%, 4.2% 78.4%, 3.8% 82.4%, 3.4% 86.4%, 3.2% 90.5%, 2.8% 97.5%, 96.1% 97.5%, 95.9% 90.5%, 95.8% 86.4%, 95.7% 82.4%, 95.4% 78.4%, 95.2% 74.4%, 95.0% 70.4%, 94.6% 66.4%, 94.1% 62.4%, 93.6% 58.4%, 93.0% 54.3%, 92.3% 50.4%, 91.6% 46.3%, 90.8% 42.3%, 90.1% 38.3%, 89.2% 34.2%, 88.2% 30.3%, 87.1% 26.2%, 85.8% 22.2%, 83.7% 18.2%, 80.7% 14.1%, 73.2% 10.2%, 66.0% 6.1%, 60.9% 0.0%",
          "alt": "Dunmo boxy leather jacket in chocolate, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g03-worn-714.webp",
            "srcSet": "/hangline/garments/g03-worn-480.webp 480w, /hangline/garments/g03-worn-714.webp 714w",
            "width": 714,
            "height": 1089,
            "alt": "Dunmo boxy leather jacket in chocolate, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g03-back-722.webp",
            "srcSet": "/hangline/garments/g03-back-480.webp 480w, /hangline/garments/g03-back-722.webp 722w",
            "width": 722,
            "height": 856,
            "alt": "Dunmo boxy leather jacket in chocolate, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g03-close-784.webp",
            "srcSet": "/hangline/garments/g03-close-480.webp 480w, /hangline/garments/g03-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Dunmo boxy leather jacket in chocolate, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 1},
          {"label": "S", "stock": 3},
          {"label": "M", "stock": 4},
          {"label": "L", "stock": 2},
          {"label": "XL", "stock": 0}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 104, "length": 52, "sleeve": 60},
        {"size": "S", "chest": 110, "length": 54, "sleeve": 61},
        {"size": "M", "chest": 116, "length": 56, "sleeve": 62},
        {"size": "L", "chest": 122, "length": 58, "sleeve": 63},
        {"size": "XL", "chest": 128, "length": 60, "sleeve": 64}
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": ["a02", "a03"],
    "standIn": "g03"
  },
  {
    "id": "g13",
    "slug": "fadel-oversized-denim-jacket-3",
    "href": "/pieces/fadel-oversized-denim-jacket-3",
    "name": "Fadel oversized denim jacket",
    "price": 119,
    "currency": "EUR",
    "description": "Light vintage wash, cut big through the body with a dropped shoulder.",
    "material": "100% cotton denim, 12 oz.",
    "care": "Machine wash cold, inside out.",
    "colourways": [
      {
        "name": "Light vintage",
        "swatch": "#9DB9D6",
        "photo": {
          "src": "/hangline/garments/g04-front-750.webp",
          "srcSet": "/hangline/garments/g04-front-480.webp 480w, /hangline/garments/g04-front-750.webp 750w",
          "width": 750,
          "height": 903,
          "hook": [0.5, 0.0022],
          "size": 1.0033,
          "shadow": {
            "near": "/hangline/garments/g04-shadow-near.webp",
            "far": "/hangline/garments/g04-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "39.5% 0.0%, 35.1% 6.0%, 26.9% 10.1%, 19.1% 14.1%, 16.5% 18.1%, 14.4% 22.1%, 13.3% 26.1%, 11.9% 30.2%, 11.3% 34.2%, 10.4% 38.2%, 9.6% 42.2%, 8.8% 46.3%, 8.1% 50.3%, 7.3% 54.3%, 6.8% 58.4%, 6.1% 62.3%, 5.6% 66.4%, 5.1% 70.4%, 4.5% 74.4%, 4.1% 78.5%, 3.7% 82.5%, 3.5% 86.5%, 3.2% 90.5%, 3.1% 97.6%, 96.4% 97.6%, 96.3% 90.5%, 96.0% 86.5%, 95.9% 82.5%, 95.6% 78.5%, 95.3% 74.4%, 94.8% 70.4%, 94.4% 66.4%, 93.9% 62.3%, 93.2% 58.4%, 92.5% 54.3%, 91.9% 50.3%, 91.2% 46.3%, 90.4% 42.2%, 89.5% 38.2%, 88.5% 34.2%, 87.6% 30.2%, 86.5% 26.1%, 85.2% 22.1%, 83.2% 18.1%, 80.5% 14.1%, 72.8% 10.1%, 65.1% 6.0%, 60.4% 0.0%",
          "alt": "Fadel oversized denim jacket in light vintage, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g04-worn-675.webp",
            "srcSet": "/hangline/garments/g04-worn-480.webp 480w, /hangline/garments/g04-worn-675.webp 675w",
            "width": 675,
            "height": 1080,
            "alt": "Fadel oversized denim jacket in light vintage, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g04-back-750.webp",
            "srcSet": "/hangline/garments/g04-back-480.webp 480w, /hangline/garments/g04-back-750.webp 750w",
            "width": 750,
            "height": 903,
            "alt": "Fadel oversized denim jacket in light vintage, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g04-close-784.webp",
            "srcSet": "/hangline/garments/g04-close-480.webp 480w, /hangline/garments/g04-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Fadel oversized denim jacket in light vintage, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 4},
          {"label": "S", "stock": 0},
          {"label": "M", "stock": 6},
          {"label": "L", "stock": 5},
          {"label": "XL", "stock": 3}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 116, "length": 66, "sleeve": 56},
        {"size": "S", "chest": 122, "length": 68, "sleeve": 57},
        {"size": "M", "chest": 128, "length": 70, "sleeve": 58},
        {"size": "L", "chest": 134, "length": 72, "sleeve": 59},
        {"size": "XL", "chest": 140, "length": 74, "sleeve": 60}
      ],
      "fitNote": "Cut big on purpose: size down one for a regular fit."
    },
    "wearWith": ["a01", "a03"],
    "standIn": "g04"
  },
  {
    "id": "g14",
    "slug": "lofta-cropped-puffer-5",
    "href": "/pieces/lofta-cropped-puffer-5",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      },
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [0.5, 0.0022],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 0},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 104, "length": 52, "sleeve": 60},
        {"size": "S", "chest": 110, "length": 54, "sleeve": 61},
        {"size": "M", "chest": 116, "length": 56, "sleeve": 62},
        {"size": "L", "chest": 122, "length": 58, "sleeve": 63},
        {"size": "XL", "chest": 128, "length": 60, "sleeve": 64}
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": ["a04", "a07"],
    "standIn": "g01"
  }
];
