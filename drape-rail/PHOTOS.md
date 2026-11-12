# Photographs and images

The demo store, Ellund, shows 14 garments (one of them in two colours) and 6 accessories. **Every garment and accessory picture is AI-generated.** We made them ourselves with AI image tools in November 2026. The wall and the tray behind them are real scans.

None of these pictures is covered by this product's MIT licence. Each keeps its own licence or terms, recorded below. A shop should replace them all with its own.

## The wall and the tray: real scans, CC0

Poly Haven's licence, as read on its live page (https://polyhaven.com/license) on 2026-11-06: all its assets are CC0, "effectively Public Domain", and may be redistributed, "or even in a product you sell". Its FAQ (https://docs.polyhaven.com/en/faq) says its textures come from photogrammetry or photometric stereo, and that it makes none procedurally or with generative AI (quoted from Floodlit's reading of 2026-11-05; not re-read today). A scan is built from many real photographs, with the lighting taken out; it is not one snapshot.

Shipped, made by `scripts/photos/surfaces.py`:

| File | Use | Scan | Source | Author | Licence | Changes |
|---|---|---|---|---|---|---|
| `public/hangline/room/wall-relief.webp` | the wall's relief, laid over the wall's own tone | plaster_grey_04 (2k) | https://polyhaven.com/a/plaster_grey_04 | Rob Tuytel | CC0 | grey, its spread evened out, one tile stretched to 1600 × 1000 |
| `public/hangline/room/tray.webp` | the tray's surface | silver_oak_veneer_01 (2k) | https://polyhaven.com/a/silver_oak_veneer_01 | Jenelle van Heerden | CC0 | its large-scale shading evened out, turned so the grain runs across, 1800 × 1800 |

The other candidates, not shipped:

| Use | Candidate | Source | Author | Real size | Licence |
|---|---|---|---|---|---|
| Wall | painted_plaster_wall (also Floodlit's) | https://polyhaven.com/a/painted_plaster_wall | Amal Kumar | 2 m | CC0 |
| Tray | washed_grey_oak_veneer | https://polyhaven.com/a/washed_grey_oak_veneer | Jenelle van Heerden | 1 m | CC0 |

No real travertine or undyed linen was found under CC0: ambientCG's 15 travertines are all procedural, and Poly Haven's only linen is dyed blue.

## Garments and accessories: AI-generated

**Every garment and accessory picture is AI-generated**, most of them with Grok (xAI). Of the 76 source files shipped, 58 name xAI, 8 carry a C2PA manifest marked as AI-made (`trainedAlgorithmicMedia`) that names no tool, and 10 carry no mark at all. Each file's marks are in the table. Nothing in this product says they are real photographs.

**Not checked:** whether the image tools' terms allow their images to ship in an MIT-licensed product. Check them yourself, or replace the pictures.

**What the pipeline did** (`scripts/photos/`): it cut each picture out of its backdrop, removed the photo's own hook above the hook point (the component draws one hook for every hanger), registered every back and second colour onto its front, and moved each back's colour onto its front's. It invents no detail: no upscaling and no inpainting. The only retouches are a crop and, for the two clip hangers, boxes where thin steel is kept (`keep` in `set.json`), listed below. A cast shadow or a shaded gap is kept out of the piece (`shadow` in `set.json`: a01 to a06 but a03, the worn views with a gap between the legs, g12 and g14), the mohair's fuzz is solved over a wider edge (`band`), and every edge is cleaned against the backdrop beside it.

| File | Used as | Source | Changes |
|---|---|---|---|
| `a01-close.png` | gallery: Up close | AI-generated; the file names xAI and Adobe but carries no C2PA manifest (a 4096 px PNG, re-saved) | centre square crop |
| `a01-top.png` | tray | AI-generated; the file names xAI and Adobe but carries no C2PA manifest (a 4096 px PNG, re-saved) | cut out |
| `a02-close.jpg` | gallery: Up close | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, centre square crop |
| `a02-top.jpg` | tray | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out |
| `a03-close.jpg` | gallery: Up close | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | centre square crop |
| `a03-top.jpg` | tray | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out |
| `a04-close.jpg` | gallery: Up close | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | centre square crop |
| `a04-top.jpg` | tray | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out |
| `a05-close.png` | gallery: Up close | AI-generated: the file carries no manifest and no tool's name | none (already square) |
| `a05-top.png` | tray | AI-generated: the file names xAI, with no C2PA manifest | cut out |
| `a06-close.png` | gallery: Up close | AI-generated: the file carries no manifest and no tool's name | none (already square) |
| `a06-top.png` | tray | AI-generated: the file carries a C2PA manifest marked `trainedAlgorithmicMedia`, naming no tool | cut out |
| `g01-back.jpg` | gallery: Back | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, colour matched to its front |
| `g01-close.jpg` | gallery: Up close | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | centre square crop |
| `g01-front.jpg` | rail and front piece | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point |
| `g01-worn.jpg` | gallery: Worn | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out |
| `g01b-back.jpg` | gallery: Back | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, colour matched to its front |
| `g01b-close.jpg` | gallery: Up close | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | centre square crop |
| `g01b-front.jpg` | rail and front piece | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, aligned to g01-front |
| `g01b-worn.jpg` | gallery: Worn | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, cropped [0, 30, 784, 1168] |
| `g02-back.jpg` | gallery: Back | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, colour matched to its front |
| `g02-close.jpg` | gallery: Up close | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | centre square crop |
| `g02-front.jpg` | rail and front piece | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point |
| `g02-worn.jpg` | gallery: Worn | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out |
| `g03-back.jpg` | gallery: Back | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, colour matched to its front |
| `g03-close.jpg` | gallery: Up close | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | centre square crop |
| `g03-front.jpg` | rail and front piece | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point |
| `g03-worn.jpg` | gallery: Worn | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out |
| `g04-back.jpg` | gallery: Back | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, colour matched to its front |
| `g04-close.jpg` | gallery: Up close | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | centre square crop |
| `g04-front.jpg` | rail and front piece | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point |
| `g04-worn.jpg` | gallery: Worn | AI-generated with Grok (xAI): the file carries a C2PA manifest marked `trainedAlgorithmicMedia` | cut out |
| `g05-back.png` | gallery: Back | AI-generated: the file carries no manifest and no tool's name | cut out, own hook removed above the hook point, colour matched to its front |
| `g05-close.png` | gallery: Up close | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | none (already square) |
| `g05-front.png` | rail and front piece | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point |
| `g05-worn.png` | gallery: Worn | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | cut out |
| `g05b-back.png` | gallery: Back | AI-generated: the file carries a C2PA manifest marked `trainedAlgorithmicMedia`, naming no tool | cut out, own hook removed above the hook point, colour matched to its front |
| `g05b-close.png` | gallery: Up close | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | none (already square) |
| `g05b-front.png` | rail: second colour, and front piece | AI-generated: the file names xAI, with no C2PA manifest | cut out, own hook removed above the hook point, aligned to g05-front |
| `g05b-worn.png` | gallery: Worn | AI-generated: the file names xAI, with no C2PA manifest | cut out |
| `g06-back.png` | gallery: Back | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, colour matched to its front |
| `g06-close.png` | gallery: Up close | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | none (already square) |
| `g06-front.png` | rail and front piece | AI-generated: the file names xAI, with no C2PA manifest | cut out, own hook removed above the hook point |
| `g06-worn.png` | gallery: Worn | AI-generated: the file names xAI, with no C2PA manifest | cut out |
| `g07-back.png` | gallery: Back | AI-generated: the file carries no manifest and no tool's name | cut out, own hook removed above the hook point, colour matched to its front |
| `g07-close.png` | gallery: Up close | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | none (already square) |
| `g07-front.png` | rail and front piece | AI-generated: the file carries no manifest and no tool's name | cut out, own hook removed above the hook point |
| `g07-worn.png` | gallery: Worn | AI-generated: the file names xAI, with no C2PA manifest | cut out |
| `g08-back.png` | gallery: Back | AI-generated: the file carries a C2PA manifest marked `trainedAlgorithmicMedia`, naming no tool | cut out, own hook removed above the hook point, colour matched to its front |
| `g08-close.png` | gallery: Up close | AI-generated: the file names xAI, with no C2PA manifest | none (already square) |
| `g08-front.png` | rail and front piece | AI-generated: the file names xAI, with no C2PA manifest | cut out, own hook removed above the hook point |
| `g08-worn.png` | gallery: Worn | AI-generated: the file names xAI, with no C2PA manifest | cut out |
| `g09-back.png` | gallery: Back | AI-generated: the file carries no manifest and no tool's name | cut out, own hook removed above the hook point, colour matched to its front |
| `g09-close.png` | gallery: Up close | AI-generated: the file names xAI, with no C2PA manifest | none (already square) |
| `g09-front.png` | rail and front piece | AI-generated: the file names xAI, with no C2PA manifest | cut out, own hook removed above the hook point |
| `g09-worn.png` | gallery: Worn | AI-generated: the file carries no manifest and no tool's name | cut out |
| `g10-back.png` | gallery: Back | AI-generated: the file carries a C2PA manifest marked `trainedAlgorithmicMedia`, naming no tool | cut out, own hook removed above the hook point, colour matched to its front |
| `g10-close.png` | gallery: Up close | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | none (already square) |
| `g10-front.png` | rail and front piece | AI-generated: the file carries a C2PA manifest marked `trainedAlgorithmicMedia`, naming no tool | cut out, own hook removed above the hook point |
| `g10-worn.png` | gallery: Worn | AI-generated: the file carries no manifest and no tool's name | cut out |
| `g11-back.png` | gallery: Back | AI-generated: the file carries a C2PA manifest marked `trainedAlgorithmicMedia`, naming no tool | cut out, own hook removed above the hook point, colour matched to its front |
| `g11-close.png` | gallery: Up close | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | none (already square) |
| `g11-front.png` | rail and front piece | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point |
| `g11-worn.png` | gallery: Worn | AI-generated: the file carries a C2PA manifest marked `trainedAlgorithmicMedia`, naming no tool | cut out |
| `g12-back.png` | gallery: Back | AI-generated: the file names xAI, with no C2PA manifest | cut out, own hook removed above the hook point, colour matched to its front |
| `g12-close.png` | gallery: Up close | AI-generated: the file names xAI, with no C2PA manifest | none (already square) |
| `g12-front.png` | rail and front piece | AI-generated: the file names xAI, with no C2PA manifest | cut out, own hook removed above the hook point |
| `g12-worn.png` | gallery: Worn | AI-generated: the file names xAI, with no C2PA manifest | cut out |
| `g13-back.png` | gallery: Back | AI-generated: the file carries no manifest and no tool's name | cut out, own hook removed above the hook point, the clip hanger's bar and rods kept by a `keep` box in `set.json`, colour matched to its front |
| `g13-close.png` | gallery: Up close | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | none (already square) |
| `g13-front.png` | rail and front piece | AI-generated: the file carries no manifest and no tool's name | cut out, own hook removed above the hook point, the clip hanger's bar and rods kept by a `keep` box in `set.json` |
| `g13-worn.png` | gallery: Worn | AI-generated: the file carries a C2PA manifest | cut out |
| `g14-back.png` | gallery: Back | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, the clip hanger's bar and rods kept by a `keep` box in `set.json`, colour matched to its front |
| `g14-close.png` | gallery: Up close | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | none (already square) |
| `g14-front.png` | rail and front piece | AI-generated: the file carries a C2PA manifest that names xAI and marks it `trainedAlgorithmicMedia` | cut out, own hook removed above the hook point, the clip hanger's bar and rods kept by a `keep` box in `set.json` |
| `g14-worn.png` | gallery: Worn | AI-generated: the file names xAI, with no C2PA manifest | cut out |

## Your own pictures

The rail needs a straight-on photograph of each garment on a hanger, on a plain backdrop. Put your pictures in `photos-source/` (or point `HANGLINE_PHOTOS` at a folder), named like the demo's (`g01-front.jpg`, `g01-back.jpg`, `a01-top.png` and so on), list them in `scripts/photos/catalogue.json`, then run:

    python -m venv photos-work/.venv
    photos-work/.venv/Scripts/python.exe -m pip install -r scripts/photos/requirements.txt
    photos-work/.venv/Scripts/python.exe scripts/photos/pipeline.py
    photos-work/.venv/Scripts/python.exe scripts/photos/export.py

(On macOS or Linux the venv's Python is `photos-work/.venv/bin/python`.) `scripts/photos/audit_edges.py` then writes 300% crops of every cut-out's edge on each ground it meets, so you can see a fringe before a shopper does.
