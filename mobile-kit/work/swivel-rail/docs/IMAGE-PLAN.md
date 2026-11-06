# Swivel: the garment set

**Superseded on 2026-11-06 by Ramin's decision.** He makes the pictures himself with AI, from one prompt file for Swivel and Drape written by the supervisor: `C:\Ramin\irinlayer\prompt\component\clothing-image-prompts.txt` (97 pictures). He changed the garments to current youth pieces (g01–g14: cropped puffer, varsity, boxy leather, oversized denim, oversized hoodie, half-zip fleece, technical shell, knit polo, striped boxy shirt, cropped mohair cardigan, satin slip dress, cropped bomber, baggy jeans, parachute cargos; second colourways g01b ice blue and g05b washed black). Every garment has a near-profile side view (65–70°, front to the image's left); g05, g09 and g13 also have a full profile (`-side90`) so he can choose the angle at P1. Background mid grey #8C8C8C. Trousers hang full length from a wooden clip hanger. Pictures arrive in `C:\Ramin\irinlayer\Temp\garments\` as `gNN-front|back|side|worn|close` (and `-side90`). Swivel picks its 10–15 garments from the 14 at P1.

The draft below is kept as it was put to him at the P0 stop.

---

A draft for Ramin's decision, not a prompt file. If he chooses to supply images, `prompt/component/swivel-image-prompts.txt` is written from this (or the supervisor merges it with Drape's into one job). Names of pieces come at P1, each searched first.

## One set for both products

Drape's session has drafted a shared shot list, `upfork-products/drape-rail/docs/SHOT-LIST.md` (14 garments; front, back, side, worn, up close; 3 second colourways; 85 pictures). It already counts Swivel's side views. Swivel takes its garments from that set rather than a list of its own, so Ramin has one job.

**Swivel uses 12 of Drape's 14:**

| Drape # | Garment | Colour | Swivel | Why |
|---|---|---|---|---|
| 1 | Long wool overcoat | camel (+ charcoal) | yes | the long piece; colourway |
| 2 | Waxed-cotton field jacket | olive | yes | pockets read side-on |
| 3 | Quilted liner jacket | navy | yes | quilting reads side-on |
| 4 | Chore jacket | indigo | yes | |
| 5 | Brushed wool overshirt | rust and ecru check | yes | the only pattern |
| 6 | Oxford shirt | pale blue (+ white) | yes | colourway |
| 7 | Camp-collar linen shirt | ecru | no | side-on, close to the oatmeal and stone pieces |
| 8 | Ribbed shawl-collar cardigan | oatmeal | yes | |
| 9 | Cable-knit crewneck | cream | no | side-on, close to the oatmeal cardigan |
| 10 | Fine merino turtleneck | forest green | yes | |
| 11 | Midi shirt dress | terracotta | yes | the dress; long |
| 12 | Belted trench coat | stone | yes | long; the belt reads side-on |
| 13 | Pleated wool trousers | mid grey | yes | trouser hanger |
| 14 | Wide-leg cord trousers | chocolate | yes | trouser hanger |

Swivel's only own pictures are the **side views**: 12 garments + 3 colourways = 15 (Drape's sheet counts 14 + 3 = 17, for all 14). Worn and up close come from the shared set where they exist.

## The side view: a decision for Ramin

In the two-photo turn, the narrowest frame is always one of its ends (LESSONS 4), so V9's "never under a third of the front width" is decided by the side photo.

- **A. True profile, 90°** (as both prompts say): honest to a real rail. Bulky pieces pass (the coats, the jackets, the cardigan: about 0.35–0.5 of the front width). Flat ones (the shirts, the dress, the trousers) are slivers of about 0.15–0.25 and fail it, and side-on they are hard to tell apart (V3).
- **B. Near profile, about 65–70°** (recommended): every piece shows a strip of its front (collar, buttons, pockets), stays above a third (a flat shirt: about 0.34 + 0.94 × 0.2 ≈ 0.53 of its front), and can be told apart on the rail. Less like a tightly packed real rail.
- Either way, three garments get both angles, so P1's strips can show A and B side by side before anything is built: the field jacket, the oxford shirt and the grey trousers. That adds 3 pictures.

## Notes for the shared set-up (for the supervisor)

- **Backdrop:** Drape's list says a pale grey backdrop. Five pieces are white, cream or near it (white oxford, ecru, oatmeal, cream, stone). Light garments on a light grey backdrop are the hard case for a clean cut-out (L-5MHR, L-S3AR: shaded white lands exactly on the backdrop's value). A **mid-grey** backdrop (about #8C8C8C), which no garment uses, makes the cut-out of both products safer.
- **Light:** Drape asks for one soft light from the upper left; Swivel for a ceiling light above and slightly in front. One large soft key above, in front and a little to the left serves both: each product draws its own shadows. No rim light (L-9VVE).
- **Hanger:** the same in both lists: natural wood, steel hook (removed above the neck by both pipelines); a matching wooden trouser hanger with a bar.
- **Resolution:** portrait, the largest the tool gives. Swivel draws the front at most about 300 pt tall in the detail, so 900 px at 3×; a 1536 px tall image with the garment at 85% of it is enough for Swivel. Drape's 1600 px rule is the stricter one.
- **Side views from the front image:** each side prompt starts from its own front image and asks for the same garment turned on its hook, the hook at the same place. Small differences in scale are fixed by the pipeline, which aligns the pair by the hook point and the shoulder line (within 2 px at 2×).
