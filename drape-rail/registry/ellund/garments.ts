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
          "src": "/hangline/garments/g01-front-790.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-790.webp 790w",
          "width": 790,
          "height": 889,
          "hook": [0.5, 0.0022],
          "size": 0.9878,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.8% 0.0%, 36.1% 6.1%, 30.2% 10.1%, 22.1% 14.1%, 18.5% 18.1%, 16.5% 22.1%, 14.9% 26.1%, 13.6% 30.1%, 12.2% 34.2%, 11.1% 38.2%, 10.2% 42.2%, 9.3% 46.2%, 8.5% 50.3%, 8.0% 54.3%, 7.4% 58.3%, 6.9% 62.3%, 6.5% 66.4%, 6.1% 70.4%, 5.9% 74.4%, 5.6% 78.4%, 5.5% 82.5%, 5.4% 86.4%, 5.4% 90.4%, 6.1% 97.6%, 93.5% 97.6%, 94.2% 90.4%, 94.2% 86.4%, 94.2% 82.5%, 94.2% 78.4%, 94.0% 74.4%, 93.9% 70.4%, 93.5% 66.4%, 93.2% 62.3%, 92.7% 58.3%, 92.3% 54.3%, 91.7% 50.3%, 90.9% 46.2%, 90.2% 42.2%, 89.3% 38.2%, 88.2% 34.2%, 87.0% 30.1%, 85.6% 26.1%, 84.0% 22.1%, 81.8% 18.1%, 78.3% 14.1%, 69.8% 10.1%, 64.2% 6.1%, 62.5% 0.0%",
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
            "src": "/hangline/garments/g01-back-790.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-790.webp 790w",
            "width": 790,
            "height": 889,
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
          "src": "/hangline/garments/g01b-front-790.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-790.webp 790w",
          "width": 790,
          "height": 889,
          "hook": [0.5, 0.0022],
          "size": 0.9878,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "37.5% 0.0%, 36.0% 6.1%, 30.4% 10.1%, 22.3% 14.1%, 18.5% 18.1%, 16.6% 22.1%, 15.0% 26.1%, 13.6% 30.1%, 12.5% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 8.9% 50.3%, 8.4% 54.3%, 7.8% 58.3%, 7.4% 62.3%, 7.0% 66.4%, 6.5% 70.4%, 6.4% 74.4%, 6.1% 78.4%, 6.0% 82.5%, 5.9% 86.4%, 5.8% 90.4%, 6.3% 97.6%, 93.2% 97.6%, 93.9% 90.4%, 93.9% 86.4%, 93.9% 82.5%, 93.7% 78.4%, 93.6% 74.4%, 93.5% 70.4%, 93.1% 66.4%, 92.8% 62.3%, 92.3% 58.3%, 91.7% 54.3%, 91.3% 50.3%, 90.7% 46.2%, 89.8% 42.2%, 89.0% 38.2%, 87.9% 34.2%, 86.8% 30.1%, 85.5% 26.1%, 83.9% 22.1%, 81.8% 18.1%, 78.0% 14.1%, 69.8% 10.1%, 64.5% 6.1%, 62.7% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-695.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-695.webp 695w",
            "width": 695,
            "height": 1138,
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-790.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-790.webp 790w",
            "width": 790,
            "height": 889,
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
    "wearWith": ["a04", "a05"]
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
          "outline": "40.2% 0.0%, 35.4% 6.0%, 25.8% 10.1%, 18.5% 14.1%, 15.2% 18.1%, 13.5% 22.1%, 12.1% 26.1%, 10.8% 30.1%, 9.7% 34.1%, 8.4% 38.2%, 7.6% 42.3%, 6.7% 46.3%, 5.9% 50.3%, 5.4% 54.3%, 4.7% 58.3%, 4.2% 62.4%, 3.8% 66.4%, 3.5% 70.4%, 3.3% 74.4%, 3.1% 78.4%, 3.0% 82.4%, 3.0% 86.5%, 3.9% 90.5%, 4.1% 97.5%, 94.5% 97.5%, 94.9% 90.5%, 95.9% 86.5%, 96.1% 82.4%, 96.1% 78.4%, 96.1% 74.4%, 95.9% 70.4%, 95.7% 66.4%, 95.4% 62.4%, 95.0% 58.3%, 94.4% 54.3%, 93.7% 50.3%, 93.0% 46.3%, 92.1% 42.3%, 91.2% 38.2%, 90.1% 34.1%, 89.0% 30.1%, 87.8% 26.1%, 86.3% 22.1%, 84.6% 18.1%, 81.5% 14.1%, 74.0% 10.1%, 64.5% 6.0%, 59.6% 0.0%",
          "alt": "Brecken varsity jacket in forest and cream, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g02-worn-667.webp",
            "srcSet": "/hangline/garments/g02-worn-480.webp 480w, /hangline/garments/g02-worn-667.webp 667w",
            "width": 667,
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
          "outline": "39.5% 0.0%, 35.1% 6.0%, 26.9% 10.1%, 19.2% 14.1%, 16.5% 18.1%, 14.4% 22.1%, 13.3% 26.1%, 12.3% 30.1%, 11.3% 34.2%, 10.4% 38.2%, 9.6% 42.2%, 8.8% 46.2%, 8.1% 50.3%, 7.3% 54.3%, 6.8% 58.3%, 6.1% 62.3%, 5.6% 66.3%, 5.1% 70.3%, 4.5% 74.4%, 4.1% 78.4%, 3.7% 82.4%, 3.5% 86.4%, 3.3% 90.4%, 3.1% 97.5%, 96.4% 97.5%, 96.1% 90.4%, 96.0% 86.4%, 95.9% 82.4%, 95.6% 78.4%, 95.3% 74.4%, 94.8% 70.3%, 94.3% 66.3%, 93.9% 62.3%, 93.2% 58.3%, 92.5% 54.3%, 91.9% 50.3%, 91.2% 46.2%, 90.4% 42.2%, 89.5% 38.2%, 88.5% 34.2%, 87.6% 30.1%, 86.5% 26.1%, 85.2% 22.1%, 83.2% 18.1%, 80.5% 14.1%, 73.1% 10.1%, 65.1% 6.0%, 60.4% 0.0%",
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
    "slug": "hoben-oversized-hoodie",
    "href": "/pieces/hoben-oversized-hoodie",
    "name": "Hoben oversized hoodie",
    "price": 79,
    "currency": "EUR",
    "description": "Heavy brushed-back fleece, a deep hood and a roomy kangaroo pocket.",
    "material": "Organic cotton fleece, 480 g/m².",
    "care": "Machine wash cold, dry flat.",
    "colourways": [
      {
        "name": "Sage",
        "swatch": "#A9B49A",
        "photo": {
          "src": "/hangline/garments/g05-front-948.webp",
          "srcSet": "/hangline/garments/g05-front-480.webp 480w, /hangline/garments/g05-front-948.webp 948w",
          "width": 948,
          "height": 1193,
          "hook": [0.5, 0.0017],
          "size": 1.0634,
          "shadow": {
            "near": "/hangline/garments/g05-shadow-near.webp",
            "far": "/hangline/garments/g05-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "30.6% 0.0%, 28.5% 6.1%, 26.1% 10.1%, 20.8% 14.1%, 18.2% 18.1%, 16.4% 22.0%, 14.9% 26.0%, 13.8% 30.0%, 12.5% 34.0%, 11.4% 38.0%, 10.4% 42.0%, 9.5% 46.0%, 8.6% 50.0%, 7.8% 54.0%, 7.0% 58.0%, 6.3% 61.9%, 5.4% 66.0%, 4.8% 69.9%, 4.4% 73.9%, 3.9% 78.0%, 3.4% 81.9%, 3.4% 85.9%, 3.7% 89.9%, 4.4% 96.8%, 95.9% 96.8%, 96.7% 89.9%, 97.0% 85.9%, 96.8% 81.9%, 96.5% 78.0%, 95.9% 73.9%, 95.4% 69.9%, 94.8% 66.0%, 94.0% 61.9%, 93.4% 58.0%, 92.6% 54.0%, 91.7% 50.0%, 90.9% 46.0%, 89.9% 42.0%, 89.0% 38.0%, 87.9% 34.0%, 86.7% 30.0%, 85.5% 26.0%, 84.0% 22.0%, 82.2% 18.1%, 79.6% 14.1%, 74.8% 10.1%, 72.8% 6.1%, 70.9% 0.0%",
          "alt": "Hoben oversized hoodie in sage, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g05-worn-931.webp",
            "srcSet": "/hangline/garments/g05-worn-480.webp 480w, /hangline/garments/g05-worn-931.webp 931w",
            "width": 931,
            "height": 1456,
            "alt": "Hoben oversized hoodie in sage, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g05-back-948.webp",
            "srcSet": "/hangline/garments/g05-back-480.webp 480w, /hangline/garments/g05-back-948.webp 948w",
            "width": 948,
            "height": 1193,
            "alt": "Hoben oversized hoodie in sage, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g05-close-960.webp",
            "srcSet": "/hangline/garments/g05-close-480.webp 480w, /hangline/garments/g05-close-960.webp 960w, /hangline/garments/g05-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Hoben oversized hoodie in sage, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 4},
          {"label": "S", "stock": 8},
          {"label": "M", "stock": 9},
          {"label": "L", "stock": 6},
          {"label": "XL", "stock": 3}
        ]
      },
      {
        "name": "Washed black",
        "swatch": "#2B2A29",
        "photo": {
          "src": "/hangline/garments/g05b-front-948.webp",
          "srcSet": "/hangline/garments/g05b-front-480.webp 480w, /hangline/garments/g05b-front-948.webp 948w",
          "width": 948,
          "height": 1193,
          "hook": [0.5, 0.0017],
          "size": 1.0634,
          "shadow": {
            "near": "/hangline/garments/g05b-shadow-near.webp",
            "far": "/hangline/garments/g05b-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "31.4% 0.0%, 28.5% 6.0%, 26.1% 10.1%, 21.2% 14.1%, 18.2% 18.1%, 16.4% 22.1%, 14.9% 26.1%, 13.8% 30.1%, 12.6% 34.1%, 11.6% 38.1%, 10.5% 42.2%, 9.7% 46.2%, 8.7% 50.2%, 7.9% 54.2%, 7.0% 58.3%, 6.3% 62.3%, 5.6% 66.3%, 4.9% 70.3%, 4.4% 74.3%, 3.9% 78.3%, 3.5% 82.3%, 3.5% 86.3%, 3.7% 90.4%, 4.4% 97.3%, 95.9% 97.3%, 96.8% 90.4%, 96.8% 86.3%, 96.8% 82.3%, 96.5% 78.3%, 95.9% 74.3%, 95.3% 70.3%, 94.8% 66.3%, 94.0% 62.3%, 93.3% 58.3%, 92.6% 54.2%, 91.7% 50.2%, 90.8% 46.2%, 89.8% 42.2%, 88.9% 38.1%, 87.8% 34.1%, 86.6% 30.1%, 85.4% 26.1%, 84.0% 22.1%, 82.0% 18.1%, 78.9% 14.1%, 74.6% 10.1%, 72.6% 6.0%, 70.8% 0.0%",
          "alt": "Hoben oversized hoodie in washed black, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g05b-worn-968.webp",
            "srcSet": "/hangline/garments/g05b-worn-480.webp 480w, /hangline/garments/g05b-worn-968.webp 968w",
            "width": 968,
            "height": 1456,
            "alt": "Hoben oversized hoodie in washed black, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g05b-back-948.webp",
            "srcSet": "/hangline/garments/g05b-back-480.webp 480w, /hangline/garments/g05b-back-948.webp 948w",
            "width": 948,
            "height": 1193,
            "alt": "Hoben oversized hoodie in washed black, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g05b-close-960.webp",
            "srcSet": "/hangline/garments/g05b-close-480.webp 480w, /hangline/garments/g05b-close-960.webp 960w, /hangline/garments/g05b-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Hoben oversized hoodie in washed black, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 4},
          {"label": "S", "stock": 8},
          {"label": "M", "stock": 9},
          {"label": "L", "stock": 6},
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
    "wearWith": ["a04", "a06"]
  },
  {
    "id": "g06",
    "slug": "pilka-half-zip-fleece",
    "href": "/pieces/pilka-half-zip-fleece",
    "name": "Pilka half-zip fleece",
    "price": 89,
    "currency": "EUR",
    "description": "Deep-pile cream fleece with a short zip, and chocolate nylon at the chest pocket, collar and cuffs.",
    "material": "Recycled polyester pile, nylon trims.",
    "care": "Machine wash cold.",
    "colourways": [
      {
        "name": "Cream and chocolate",
        "swatch": "#E6DCC8",
        "photo": {
          "src": "/hangline/garments/g06-front-960.webp",
          "srcSet": "/hangline/garments/g06-front-480.webp 480w, /hangline/garments/g06-front-960.webp 960w, /hangline/garments/g06-front-1032.webp 1032w",
          "width": 1032,
          "height": 1205,
          "hook": [0.5, 0.0017],
          "size": 1.0741,
          "shadow": {
            "near": "/hangline/garments/g06-shadow-near.webp",
            "far": "/hangline/garments/g06-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "38.6% 0.0%, 36.0% 6.1%, 26.8% 10.1%, 19.6% 14.1%, 17.3% 18.2%, 15.7% 22.2%, 14.2% 26.2%, 13.1% 30.2%, 12.1% 34.3%, 11.0% 38.3%, 10.0% 42.3%, 9.2% 46.3%, 8.3% 50.3%, 7.4% 54.4%, 6.7% 58.4%, 6.1% 62.4%, 5.4% 66.4%, 4.7% 70.5%, 4.1% 74.5%, 3.7% 78.5%, 3.4% 82.5%, 3.2% 86.6%, 3.3% 90.6%, 4.4% 97.6%, 95.6% 97.6%, 96.6% 90.6%, 96.6% 86.6%, 96.5% 82.5%, 96.1% 78.5%, 95.6% 74.5%, 95.0% 70.5%, 94.4% 66.4%, 93.6% 62.4%, 93.1% 58.4%, 92.3% 54.4%, 91.4% 50.3%, 90.5% 46.3%, 89.7% 42.3%, 88.8% 38.3%, 87.8% 34.3%, 86.8% 30.2%, 85.7% 26.2%, 84.4% 22.2%, 82.7% 18.2%, 80.4% 14.1%, 72.9% 10.1%, 64.0% 6.1%, 61.3% 0.0%",
          "alt": "Pilka half-zip fleece in cream and chocolate, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g06-worn-960.webp",
            "srcSet": "/hangline/garments/g06-worn-480.webp 480w, /hangline/garments/g06-worn-960.webp 960w, /hangline/garments/g06-worn-1019.webp 1019w",
            "width": 1019,
            "height": 1456,
            "alt": "Pilka half-zip fleece in cream and chocolate, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g06-back-960.webp",
            "srcSet": "/hangline/garments/g06-back-480.webp 480w, /hangline/garments/g06-back-960.webp 960w, /hangline/garments/g06-back-1032.webp 1032w",
            "width": 1032,
            "height": 1205,
            "alt": "Pilka half-zip fleece in cream and chocolate, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g06-close-960.webp",
            "srcSet": "/hangline/garments/g06-close-480.webp 480w, /hangline/garments/g06-close-960.webp 960w, /hangline/garments/g06-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Pilka half-zip fleece in cream and chocolate, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 2},
          {"label": "S", "stock": 5},
          {"label": "M", "stock": 5},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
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
    "wearWith": ["a01"]
  },
  {
    "id": "g07",
    "slug": "vorrel-shell-jacket",
    "href": "/pieces/vorrel-shell-jacket",
    "name": "Vorrel shell jacket",
    "price": 159,
    "currency": "EUR",
    "description": "A light ripstop shell in cobalt, with black shoulders, a toggled hood and two zip pockets.",
    "material": "Recycled nylon ripstop.",
    "care": "Machine wash cold, reproof now and then.",
    "colourways": [
      {
        "name": "Cobalt",
        "swatch": "#2350A6",
        "photo": {
          "src": "/hangline/garments/g07-front-960.webp",
          "srcSet": "/hangline/garments/g07-front-480.webp 480w, /hangline/garments/g07-front-960.webp 960w, /hangline/garments/g07-front-1050.webp 1050w",
          "width": 1050,
          "height": 1205,
          "hook": [0.5, 0.0017],
          "size": 1.0741,
          "shadow": {
            "near": "/hangline/garments/g07-shadow-near.webp",
            "far": "/hangline/garments/g07-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "33.3% 0.0%, 30.9% 6.1%, 30.0% 10.1%, 23.7% 14.1%, 18.7% 18.2%, 17.1% 22.2%, 15.7% 26.2%, 14.4% 30.2%, 13.2% 34.2%, 12.1% 38.3%, 11.2% 42.3%, 10.2% 46.3%, 9.4% 50.3%, 8.6% 54.3%, 7.8% 58.3%, 7.0% 62.4%, 6.3% 66.4%, 5.7% 70.4%, 5.1% 74.4%, 4.4% 78.4%, 3.8% 82.4%, 3.4% 86.5%, 3.0% 90.5%, 2.8% 97.6%, 97.1% 97.6%, 96.9% 90.5%, 96.6% 86.5%, 96.2% 82.4%, 95.6% 78.4%, 95.0% 74.4%, 94.3% 70.4%, 93.7% 66.4%, 92.9% 62.4%, 92.2% 58.3%, 91.4% 54.3%, 90.5% 50.3%, 89.6% 46.3%, 88.5% 42.3%, 87.5% 38.3%, 86.3% 34.2%, 85.2% 30.2%, 84.0% 26.2%, 82.5% 22.2%, 80.9% 18.2%, 76.0% 14.1%, 69.8% 10.1%, 68.9% 6.1%, 66.2% 0.0%",
          "alt": "Vorrel shell jacket in cobalt, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g07-worn-955.webp",
            "srcSet": "/hangline/garments/g07-worn-480.webp 480w, /hangline/garments/g07-worn-955.webp 955w",
            "width": 955,
            "height": 1456,
            "alt": "Vorrel shell jacket in cobalt, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g07-back-960.webp",
            "srcSet": "/hangline/garments/g07-back-480.webp 480w, /hangline/garments/g07-back-960.webp 960w, /hangline/garments/g07-back-1050.webp 1050w",
            "width": 1050,
            "height": 1205,
            "alt": "Vorrel shell jacket in cobalt, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g07-close-960.webp",
            "srcSet": "/hangline/garments/g07-close-480.webp 480w, /hangline/garments/g07-close-960.webp 960w, /hangline/garments/g07-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Vorrel shell jacket in cobalt, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 1},
          {"label": "S", "stock": 4},
          {"label": "M", "stock": 6},
          {"label": "L", "stock": 4},
          {"label": "XL", "stock": 2}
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
    "wearWith": ["a03", "a04"]
  },
  {
    "id": "g08",
    "slug": "ribbo-knit-polo",
    "href": "/pieces/ribbo-knit-polo",
    "name": "Ribbo knit polo",
    "price": 69,
    "currency": "EUR",
    "description": "A short-sleeved knit polo in thin chocolate stripes, with an open collar and a ribbed hem.",
    "material": "Cotton knit.",
    "care": "Hand wash cold, dry flat.",
    "colourways": [
      {
        "name": "Ecru stripe",
        "swatch": "#E8E0CC",
        "photo": {
          "src": "/hangline/garments/g08-front-960.webp",
          "srcSet": "/hangline/garments/g08-front-480.webp 480w, /hangline/garments/g08-front-960.webp 960w, /hangline/garments/g08-front-974.webp 974w",
          "width": 974,
          "height": 1206,
          "hook": [0.5, 0.0017],
          "size": 1.0749,
          "shadow": {
            "near": "/hangline/garments/g08-shadow-near.webp",
            "far": "/hangline/garments/g08-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "41.2% 0.0%, 35.5% 6.1%, 27.4% 10.1%, 18.0% 14.1%, 14.4% 18.2%, 12.5% 22.2%, 10.6% 26.2%, 8.9% 30.2%, 7.2% 34.2%, 5.7% 38.3%, 4.1% 42.3%, 3.4% 46.3%, 3.1% 50.3%, 12.2% 54.3%, 19.2% 58.3%, 19.2% 62.4%, 19.1% 66.4%, 19.1% 70.4%, 19.1% 74.4%, 19.1% 78.4%, 19.2% 82.5%, 19.4% 86.5%, 19.8% 90.5%, 20.8% 97.5%, 78.4% 97.5%, 79.4% 90.5%, 79.8% 86.5%, 80.2% 82.5%, 80.3% 78.4%, 80.4% 74.4%, 80.4% 70.4%, 80.3% 66.4%, 80.3% 62.4%, 80.3% 58.3%, 87.1% 54.3%, 96.5% 50.3%, 96.2% 46.3%, 95.3% 42.3%, 93.9% 38.3%, 92.3% 34.2%, 90.6% 30.2%, 88.9% 26.2%, 87.0% 22.2%, 85.0% 18.2%, 81.0% 14.1%, 71.7% 10.1%, 64.1% 6.1%, 58.7% 0.0%",
          "alt": "Ribbo knit polo in ecru stripe, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g08-worn-914.webp",
            "srcSet": "/hangline/garments/g08-worn-480.webp 480w, /hangline/garments/g08-worn-914.webp 914w",
            "width": 914,
            "height": 1456,
            "alt": "Ribbo knit polo in ecru stripe, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g08-back-960.webp",
            "srcSet": "/hangline/garments/g08-back-480.webp 480w, /hangline/garments/g08-back-960.webp 960w, /hangline/garments/g08-back-974.webp 974w",
            "width": 974,
            "height": 1206,
            "alt": "Ribbo knit polo in ecru stripe, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g08-close-960.webp",
            "srcSet": "/hangline/garments/g08-close-480.webp 480w, /hangline/garments/g08-close-960.webp 960w, /hangline/garments/g08-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Ribbo knit polo in ecru stripe, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 6},
          {"label": "L", "stock": 3},
          {"label": "XL", "stock": 1}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 98, "length": 60, "sleeve": 20},
        {"size": "S", "chest": 104, "length": 62, "sleeve": 21},
        {"size": "M", "chest": 110, "length": 64, "sleeve": 22},
        {"size": "L", "chest": 116, "length": 66, "sleeve": 23},
        {"size": "XL", "chest": 122, "length": 68, "sleeve": 24}
      ],
      "fitNote": "True to size."
    },
    "wearWith": ["a02", "a05"]
  },
  {
    "id": "g09",
    "slug": "stripa-boxy-shirt",
    "href": "/pieces/stripa-boxy-shirt",
    "name": "Stripa boxy shirt",
    "price": 59,
    "currency": "EUR",
    "description": "An oversized boxy shirt in a crisp blue and white stripe, with a point collar and long sleeves.",
    "material": "Cotton poplin.",
    "care": "Machine wash 30°.",
    "colourways": [
      {
        "name": "Blue stripe",
        "swatch": "#5B7FB4",
        "photo": {
          "src": "/hangline/garments/g09-front-960.webp",
          "srcSet": "/hangline/garments/g09-front-480.webp 480w, /hangline/garments/g09-front-960.webp 960w, /hangline/garments/g09-front-972.webp 972w",
          "width": 972,
          "height": 1205,
          "hook": [0.5, 0.0017],
          "size": 1.0741,
          "shadow": {
            "near": "/hangline/garments/g09-shadow-near.webp",
            "far": "/hangline/garments/g09-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "42.1% 0.0%, 35.5% 6.2%, 26.7% 10.2%, 20.1% 14.2%, 17.8% 18.2%, 16.2% 22.2%, 15.1% 26.2%, 14.0% 30.2%, 12.9% 34.2%, 11.9% 38.3%, 10.9% 42.2%, 10.0% 46.3%, 9.1% 50.3%, 8.3% 54.3%, 7.4% 58.3%, 6.6% 62.3%, 6.1% 66.3%, 5.8% 70.3%, 5.4% 74.3%, 5.2% 78.3%, 4.1% 82.3%, 3.2% 86.3%, 3.2% 90.3%, 19.5% 97.3%, 80.6% 97.3%, 96.8% 90.3%, 97.0% 86.3%, 96.1% 82.3%, 94.9% 78.3%, 94.7% 74.3%, 94.4% 70.3%, 94.0% 66.3%, 93.4% 62.3%, 92.7% 58.3%, 91.8% 54.3%, 91.0% 50.3%, 90.1% 46.3%, 89.2% 42.2%, 88.1% 38.3%, 87.1% 34.2%, 86.1% 30.2%, 85.0% 26.2%, 83.8% 22.2%, 82.2% 18.2%, 79.9% 14.2%, 73.4% 10.2%, 64.5% 6.2%, 57.9% 0.0%",
          "alt": "Stripa boxy shirt in blue stripe, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g09-worn-857.webp",
            "srcSet": "/hangline/garments/g09-worn-480.webp 480w, /hangline/garments/g09-worn-857.webp 857w",
            "width": 857,
            "height": 1456,
            "alt": "Stripa boxy shirt in blue stripe, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g09-back-960.webp",
            "srcSet": "/hangline/garments/g09-back-480.webp 480w, /hangline/garments/g09-back-960.webp 960w, /hangline/garments/g09-back-972.webp 972w",
            "width": 972,
            "height": 1205,
            "alt": "Stripa boxy shirt in blue stripe, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g09-close-960.webp",
            "srcSet": "/hangline/garments/g09-close-480.webp 480w, /hangline/garments/g09-close-960.webp 960w, /hangline/garments/g09-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Stripa boxy shirt in blue stripe, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 6},
          {"label": "M", "stock": 7},
          {"label": "L", "stock": 5},
          {"label": "XL", "stock": 2}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 98, "length": 60, "sleeve": 20},
        {"size": "S", "chest": 104, "length": 62, "sleeve": 21},
        {"size": "M", "chest": 110, "length": 64, "sleeve": 22},
        {"size": "L", "chest": 116, "length": 66, "sleeve": 23},
        {"size": "XL", "chest": 122, "length": 68, "sleeve": 24}
      ],
      "fitNote": "True to size."
    },
    "wearWith": ["a05", "a06"]
  },
  {
    "id": "g10",
    "slug": "ombrel-mohair-cardigan",
    "href": "/pieces/ombrel-mohair-cardigan",
    "name": "Ombrel mohair cardigan",
    "price": 99,
    "currency": "EUR",
    "description": "Cropped and airy, with a halo of mohair and small pearl buttons.",
    "material": "Mohair, wool and polyamide.",
    "care": "Hand wash cold, dry flat.",
    "colourways": [
      {
        "name": "Lilac",
        "swatch": "#C5B4D6",
        "photo": {
          "src": "/hangline/garments/g10-front-950.webp",
          "srcSet": "/hangline/garments/g10-front-480.webp 480w, /hangline/garments/g10-front-950.webp 950w",
          "width": 950,
          "height": 1206,
          "hook": [0.5, 0.0017],
          "size": 1.0749,
          "shadow": {
            "near": "/hangline/garments/g10-shadow-near.webp",
            "far": "/hangline/garments/g10-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "41.3% 0.0%, 34.7% 6.1%, 24.1% 10.1%, 16.0% 14.1%, 13.7% 18.2%, 12.2% 22.2%, 11.0% 26.2%, 9.7% 30.2%, 9.2% 34.2%, 8.4% 38.3%, 7.9% 42.3%, 7.0% 46.3%, 6.5% 50.3%, 5.9% 54.3%, 5.1% 58.3%, 4.8% 62.4%, 4.4% 66.4%, 4.1% 70.4%, 3.6% 74.4%, 3.3% 78.4%, 3.3% 82.5%, 3.5% 86.5%, 3.9% 90.5%, 4.6% 97.5%, 94.9% 97.5%, 95.7% 90.5%, 96.3% 86.5%, 96.0% 82.5%, 95.9% 78.4%, 95.6% 74.4%, 95.2% 70.4%, 94.8% 66.4%, 94.3% 62.4%, 93.5% 58.3%, 93.0% 54.3%, 92.4% 50.3%, 91.8% 46.3%, 91.2% 42.3%, 90.5% 38.3%, 89.9% 34.2%, 89.1% 30.2%, 88.4% 26.2%, 87.4% 22.2%, 86.0% 18.2%, 83.9% 14.1%, 76.0% 10.1%, 65.7% 6.1%, 58.8% 0.0%",
          "alt": "Ombrel mohair cardigan in lilac, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g10-worn-963.webp",
            "srcSet": "/hangline/garments/g10-worn-480.webp 480w, /hangline/garments/g10-worn-963.webp 963w",
            "width": 963,
            "height": 1456,
            "alt": "Ombrel mohair cardigan in lilac, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g10-back-950.webp",
            "srcSet": "/hangline/garments/g10-back-480.webp 480w, /hangline/garments/g10-back-950.webp 950w",
            "width": 950,
            "height": 1206,
            "alt": "Ombrel mohair cardigan in lilac, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g10-close-960.webp",
            "srcSet": "/hangline/garments/g10-close-480.webp 480w, /hangline/garments/g10-close-960.webp 960w, /hangline/garments/g10-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Ombrel mohair cardigan in lilac, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 2},
          {"label": "S", "stock": 4},
          {"label": "M", "stock": 4},
          {"label": "L", "stock": 2},
          {"label": "XL", "stock": 0}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 98, "length": 60, "sleeve": 20},
        {"size": "S", "chest": 104, "length": 62, "sleeve": 21},
        {"size": "M", "chest": 110, "length": 64, "sleeve": 22},
        {"size": "L", "chest": 116, "length": 66, "sleeve": 23},
        {"size": "XL", "chest": 122, "length": 68, "sleeve": 24}
      ],
      "fitNote": "True to size."
    },
    "wearWith": ["a06"]
  },
  {
    "id": "g11",
    "slug": "lustra-satin-slip-dress",
    "href": "/pieces/lustra-satin-slip-dress",
    "name": "Lustra satin slip dress",
    "price": 89,
    "currency": "EUR",
    "description": "A bias-cut midi slip on thin straps, with a soft sheen.",
    "material": "Recycled polyester satin.",
    "care": "Hand wash cold.",
    "colourways": [
      {
        "name": "Champagne",
        "swatch": "#D8C3A0",
        "photo": {
          "src": "/hangline/garments/g11-front-512.webp",
          "srcSet": "/hangline/garments/g11-front-480.webp 480w, /hangline/garments/g11-front-512.webp 512w",
          "width": 512,
          "height": 1314,
          "hook": [0.5, 0.0015],
          "size": 1.1712,
          "shadow": {
            "near": "/hangline/garments/g11-shadow-near.webp",
            "far": "/hangline/garments/g11-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "36.9% 0.0%, 17.9% 6.1%, 9.2% 10.1%, 19.7% 14.1%, 22.2% 18.2%, 20.3% 22.2%, 19.9% 26.2%, 21.8% 30.2%, 23.4% 34.2%, 23.0% 38.2%, 21.5% 42.2%, 20.1% 46.2%, 19.1% 50.3%, 18.3% 54.3%, 17.7% 58.3%, 17.4% 62.3%, 16.8% 66.3%, 16.0% 70.3%, 15.0% 74.3%, 14.0% 78.3%, 12.9% 82.4%, 11.7% 86.4%, 10.1% 90.4%, 9.7% 96.9%, 92.2% 96.9%, 91.6% 90.4%, 90.1% 86.4%, 88.9% 82.4%, 87.9% 78.3%, 86.9% 74.3%, 86.2% 70.3%, 85.4% 66.3%, 84.6% 62.3%, 83.8% 58.3%, 82.8% 54.3%, 81.9% 50.3%, 81.1% 46.2%, 79.7% 42.2%, 78.2% 38.2%, 78.0% 34.2%, 79.5% 30.2%, 81.7% 26.2%, 81.7% 22.2%, 79.1% 18.2%, 81.1% 14.1%, 91.2% 10.1%, 83.0% 6.1%, 63.9% 0.0%",
          "alt": "Lustra satin slip dress in champagne, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g11-worn-508.webp",
            "srcSet": "/hangline/garments/g11-worn-480.webp 480w, /hangline/garments/g11-worn-508.webp 508w",
            "width": 508,
            "height": 1456,
            "alt": "Lustra satin slip dress in champagne, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g11-back-512.webp",
            "srcSet": "/hangline/garments/g11-back-480.webp 480w, /hangline/garments/g11-back-512.webp 512w",
            "width": 512,
            "height": 1314,
            "alt": "Lustra satin slip dress in champagne, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g11-close-960.webp",
            "srcSet": "/hangline/garments/g11-close-480.webp 480w, /hangline/garments/g11-close-960.webp 960w, /hangline/garments/g11-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Lustra satin slip dress in champagne, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 5},
          {"label": "M", "stock": 4},
          {"label": "L", "stock": 2}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "XS", "chest": 80, "length": 112},
        {"size": "S", "chest": 86, "length": 114},
        {"size": "M", "chest": 92, "length": 116},
        {"size": "L", "chest": 98, "length": 118}
      ],
      "fitNote": "Bias cut, so it follows the body: take your usual size."
    },
    "wearWith": ["a06", "a05"]
  },
  {
    "id": "g12",
    "slug": "kestro-cropped-bomber",
    "href": "/pieces/kestro-cropped-bomber",
    "name": "Kestro cropped bomber",
    "price": 129,
    "currency": "EUR",
    "description": "A short bomber in a wool blend, with rib-knit collar, cuffs and hem in the same colour.",
    "material": "Wool blend, recycled fill.",
    "care": "Dry clean, or hand wash cold.",
    "colourways": [
      {
        "name": "Burgundy",
        "swatch": "#6B2232",
        "photo": {
          "src": "/hangline/garments/g12-front-960.webp",
          "srcSet": "/hangline/garments/g12-front-480.webp 480w, /hangline/garments/g12-front-960.webp 960w, /hangline/garments/g12-front-1016.webp 1016w",
          "width": 1016,
          "height": 1205,
          "hook": [0.5, 0.0017],
          "size": 1.0741,
          "shadow": {
            "near": "/hangline/garments/g12-shadow-near.webp",
            "far": "/hangline/garments/g12-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "42.4% 0.0%, 34.3% 6.1%, 25.7% 10.1%, 18.7% 14.1%, 16.0% 18.2%, 14.4% 22.2%, 13.3% 26.2%, 12.1% 30.2%, 11.0% 34.2%, 10.0% 38.3%, 9.0% 42.3%, 8.2% 46.3%, 7.3% 50.3%, 6.5% 54.3%, 5.8% 58.3%, 5.1% 62.4%, 4.4% 66.4%, 3.8% 70.4%, 3.3% 74.4%, 3.0% 78.4%, 2.9% 82.4%, 3.0% 86.5%, 4.4% 90.5%, 5.2% 97.5%, 94.4% 97.5%, 95.2% 90.5%, 96.6% 86.5%, 96.7% 82.4%, 96.6% 78.4%, 96.3% 74.4%, 95.8% 70.4%, 95.2% 66.4%, 94.5% 62.4%, 93.8% 58.3%, 93.0% 54.3%, 92.2% 50.3%, 91.5% 46.3%, 90.6% 42.3%, 89.6% 38.3%, 88.6% 34.2%, 87.4% 30.2%, 86.3% 26.2%, 85.1% 22.2%, 83.5% 18.2%, 80.8% 14.1%, 73.8% 10.1%, 65.3% 6.1%, 57.4% 0.0%",
          "alt": "Kestro cropped bomber in burgundy, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g12-worn-895.webp",
            "srcSet": "/hangline/garments/g12-worn-480.webp 480w, /hangline/garments/g12-worn-895.webp 895w",
            "width": 895,
            "height": 1456,
            "alt": "Kestro cropped bomber in burgundy, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g12-back-960.webp",
            "srcSet": "/hangline/garments/g12-back-480.webp 480w, /hangline/garments/g12-back-960.webp 960w, /hangline/garments/g12-back-1016.webp 1016w",
            "width": 1016,
            "height": 1205,
            "alt": "Kestro cropped bomber in burgundy, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g12-close-960.webp",
            "srcSet": "/hangline/garments/g12-close-480.webp 480w, /hangline/garments/g12-close-960.webp 960w, /hangline/garments/g12-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Kestro cropped bomber in burgundy, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 2},
          {"label": "S", "stock": 5},
          {"label": "M", "stock": 5},
          {"label": "L", "stock": 3},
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
    "wearWith": ["a04", "a03"]
  },
  {
    "id": "g13",
    "slug": "dravo-baggy-jeans",
    "href": "/pieces/dravo-baggy-jeans",
    "name": "Dravo baggy jeans",
    "price": 89,
    "currency": "EUR",
    "description": "Wide and straight through the leg from a high waist, in a mid-blue wash.",
    "material": "100% cotton denim.",
    "care": "Machine wash cold, inside out.",
    "colourways": [
      {
        "name": "Mid blue",
        "swatch": "#4F6E95",
        "photo": {
          "src": "/hangline/garments/g13-front-680.webp",
          "srcSet": "/hangline/garments/g13-front-480.webp 480w, /hangline/garments/g13-front-680.webp 680w",
          "width": 680,
          "height": 1300,
          "hook": [0.5, 0.0015],
          "size": 1.1587,
          "shadow": {
            "near": "/hangline/garments/g13-shadow-near.webp",
            "far": "/hangline/garments/g13-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "20.1% 0.0%, 19.1% 6.0%, 18.1% 10.0%, 16.6% 14.1%, 15.4% 18.1%, 14.5% 22.1%, 13.8% 26.1%, 13.1% 30.1%, 12.5% 34.2%, 12.0% 38.2%, 11.4% 42.2%, 10.9% 46.2%, 10.3% 50.2%, 9.8% 54.2%, 9.2% 58.2%, 8.7% 62.2%, 8.2% 66.3%, 7.8% 70.3%, 7.3% 74.3%, 6.9% 78.3%, 6.6% 82.3%, 6.2% 86.3%, 5.7% 90.4%, 5.4% 97.0%, 94.4% 97.0%, 94.3% 90.4%, 93.8% 86.3%, 93.6% 82.3%, 93.1% 78.3%, 92.7% 74.3%, 92.2% 70.3%, 91.8% 66.3%, 91.3% 62.2%, 90.8% 58.2%, 90.2% 54.2%, 89.6% 50.2%, 89.1% 46.2%, 88.6% 42.2%, 87.8% 38.2%, 87.4% 34.2%, 86.8% 30.1%, 86.1% 26.1%, 85.3% 22.1%, 84.4% 18.1%, 83.3% 14.1%, 81.8% 10.0%, 80.6% 6.0%, 79.9% 0.0%",
          "alt": "Dravo baggy jeans in mid blue, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g13-worn-623.webp",
            "srcSet": "/hangline/garments/g13-worn-480.webp 480w, /hangline/garments/g13-worn-623.webp 623w",
            "width": 623,
            "height": 1456,
            "alt": "Dravo baggy jeans in mid blue, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g13-back-680.webp",
            "srcSet": "/hangline/garments/g13-back-480.webp 480w, /hangline/garments/g13-back-680.webp 680w",
            "width": 680,
            "height": 1300,
            "alt": "Dravo baggy jeans in mid blue, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g13-close-960.webp",
            "srcSet": "/hangline/garments/g13-close-480.webp 480w, /hangline/garments/g13-close-960.webp 960w, /hangline/garments/g13-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Dravo baggy jeans in mid blue, up close"
          }
        ],
        "sizes": [
          {"label": "26", "stock": 2},
          {"label": "28", "stock": 5},
          {"label": "30", "stock": 6},
          {"label": "32", "stock": 5},
          {"label": "34", "stock": 2}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "26", "waist": 68, "length": 104},
        {"size": "28", "waist": 72, "length": 105},
        {"size": "30", "waist": 77, "length": 106},
        {"size": "32", "waist": 82, "length": 107},
        {"size": "34", "waist": 87, "length": 108}
      ],
      "fitNote": "Low on the hip and loose in the leg."
    },
    "wearWith": ["a02", "a01"]
  },
  {
    "id": "g14",
    "slug": "zemmo-parachute-cargos",
    "href": "/pieces/zemmo-parachute-cargos",
    "name": "Zemmo parachute cargos",
    "price": 79,
    "currency": "EUR",
    "description": "Light khaki nylon with flap cargo pockets, an elastic waist and toggles at the hem.",
    "material": "Nylon.",
    "care": "Machine wash cold.",
    "colourways": [
      {
        "name": "Khaki",
        "swatch": "#9A9068",
        "photo": {
          "src": "/hangline/garments/g14-front-660.webp",
          "srcSet": "/hangline/garments/g14-front-480.webp 480w, /hangline/garments/g14-front-660.webp 660w",
          "width": 660,
          "height": 1306,
          "hook": [0.5, 0.0015],
          "size": 1.1641,
          "shadow": {
            "near": "/hangline/garments/g14-shadow-near.webp",
            "far": "/hangline/garments/g14-shadow-far.webp",
            "pad": 0.18
          },
          "outline": "18.5% 0.0%, 19.3% 6.0%, 16.8% 10.1%, 15.0% 14.1%, 13.6% 18.1%, 12.6% 22.1%, 11.5% 26.0%, 10.0% 30.1%, 9.4% 34.1%, 8.5% 38.1%, 7.9% 42.0%, 7.7% 46.1%, 7.7% 50.1%, 7.1% 54.1%, 6.5% 58.0%, 6.2% 62.0%, 5.9% 66.0%, 5.8% 70.1%, 5.6% 74.0%, 5.5% 78.0%, 5.6% 82.0%, 5.9% 86.0%, 6.5% 90.0%, 7.4% 96.6%, 92.4% 96.6%, 93.3% 90.0%, 94.1% 86.0%, 94.4% 82.0%, 94.5% 78.0%, 94.5% 74.0%, 94.5% 70.1%, 94.2% 66.0%, 93.9% 62.0%, 93.8% 58.0%, 93.3% 54.1%, 92.6% 50.1%, 92.6% 46.1%, 92.4% 42.0%, 91.8% 38.1%, 90.9% 34.1%, 90.3% 30.1%, 88.6% 26.0%, 87.7% 22.1%, 86.5% 18.1%, 85.3% 14.1%, 83.5% 10.1%, 81.0% 6.0%, 81.7% 0.0%",
          "alt": "Zemmo parachute cargos in khaki, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g14-worn-643.webp",
            "srcSet": "/hangline/garments/g14-worn-480.webp 480w, /hangline/garments/g14-worn-643.webp 643w",
            "width": 643,
            "height": 1456,
            "alt": "Zemmo parachute cargos in khaki, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g14-back-660.webp",
            "srcSet": "/hangline/garments/g14-back-480.webp 480w, /hangline/garments/g14-back-660.webp 660w",
            "width": 660,
            "height": 1306,
            "alt": "Zemmo parachute cargos in khaki, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g14-close-960.webp",
            "srcSet": "/hangline/garments/g14-close-480.webp 480w, /hangline/garments/g14-close-960.webp 960w, /hangline/garments/g14-close-1264.webp 1264w",
            "width": 1264,
            "height": 1264,
            "alt": "Zemmo parachute cargos in khaki, up close"
          }
        ],
        "sizes": [
          {"label": "XS", "stock": 3},
          {"label": "S", "stock": 5},
          {"label": "M", "stock": 5},
          {"label": "L", "stock": 3},
          {"label": "XL", "stock": 1}
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {"size": "26", "waist": 68, "length": 104},
        {"size": "28", "waist": 72, "length": 105},
        {"size": "30", "waist": 77, "length": 106},
        {"size": "32", "waist": 82, "length": 107},
        {"size": "34", "waist": 87, "length": 108}
      ],
      "fitNote": "Low on the hip and loose in the leg."
    },
    "wearWith": ["a03"]
  }
];
