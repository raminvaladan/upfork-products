# Progress: Swivel

Working notes for `mobile-kit/products/swivel-rail/`. They live outside the product folder because everything in it ships.

## P0: photographs (started 2026-11-06)

**Lessons read first:** `preflight` with the task sentence (10 lessons: L-ENTT, L-X0AC, L-YPAV, L-N221, L-78XY, L-H8MN, L-KW6J, L-NK3G, L-PAFH, L-G4HZ); `get_lesson` L-1D5M, L-46AG, L-1ZTV, L-9VVE, L-7GKR. Floodlit's P0 note in the shared notes folder. The product's `package.json` does not exist yet, so the second `preflight` comes at P1.

**Read:** the prompt whole; the kit README whole; Drape's prompt §0–§6; reference sheets 01 and 08.

### Sources from this laptop (2026-11-06, about 14:30, `loc=IR`, no VPN)

| Source | Answer |
|---|---|
| Pexels, Unsplash, Pixabay, Burst, StockSnap, their CDNs and APIs | 000 after about 2.2 s |
| Freepik, publicdomainpictures.net, Openverse API | 000 after 12 s |
| openverse.org, rawpixel | 403 |
| commons.wikimedia.org, upload.wikimedia.org | 200 |

### The count

**Usable garments with a matched front and side view on a hanger, at 1200 px or more: 0 found.**

- **Wikimedia Commons (measured):** 19 searches (`scripts/photos/commons-survey.py`), 432 unique photographs, all seen as contact sheets (`review/v1–v3.jpg`, git-ignored). About 60 show a garment at all. 4 show a single garment on a hanger on a plain background, front only: a blank shirt (CC BY-SA 4.0), a T-shirt template (CC BY 2.0), a samue on a wall (CC0), a waistcoat (CC BY-SA 3.0). None has a side view. The only matched series are museum records on stands (an army coat, front/side/back, with insignia; a gown), which do not hang like a garment on a hanger (LESSONS 7). Share-alike licences would also sit awkwardly in an MIT package.
- **Pexels, Unsplash, Pixabay, Burst (not measured):** blocked here without the VPN. Web search, which runs outside, found plain-background "jacket on a wooden hanger" photos mostly on paid sites (Adobe Stock, Pixel-shot), front only, and no free matched side views. That is a hint, not a count; a real count needs the VPN.
- **Drape's own survey** (`drape-rail/docs/LESSONS.md`) hit the same blocks: its web fetch leaves from this machine and is refused too.

**Choices for Ramin:** (1) turn the VPN on so the stock sites can be counted, expecting the front-only fallback for most pieces; or (2) images he generates himself, as for Floodlit, from one shared set with Drape (`IMAGE-PLAN.md`).

### Names

- **Ferne** (the store): a real women's clothing boutique has it, Ferne Boutique in Ann Arbor (ferneboutique.com). Per §5 it must change.
- **Swivel** (the product): FaceCake's "Swivel" was a virtual fitting-room app for clothing shops (2011), and "Swivel Selfie" a mobile shopping app (CES 2016); a "Swivel Girl" clothing trademark exists. A fashion-shopping product with the same name.
- Searched and found no exact match (near names in brackets): store Ostrel (Ostrya), Arnsel (ARNE), Tovel (TOVE), Wendle (Wendell); product Turnrail, Hookturn.

### Drape

`drape-rail/` appeared during P0 with a shared shot list, `drape-rail/docs/SHOT-LIST.md` (14 garments, 85 pictures, side views counted for Swivel). It has no `PROGRESS.md` or image-prompt file yet. Swivel takes 12 of its 14 garments; its only own pictures are 15 side views (`IMAGE-PLAN.md`). Two notes for the merged job: a mid-grey backdrop instead of pale grey, for the five light pieces, and the side-view angle.

### Decisions put to Ramin at the P0 stop

1. Real photographs (VPN on, count the stock sites, mostly front-only) or images he generates.
2. The side view: true profile (90°) or near profile (about 65–70°, recommended); three garments in both for P1's strips.
3. The store's name: Ferne is taken; Ostrel or Arnsel, or his own.
4. The product's name: Swivel was a fashion-shopping app (FaceCake); keep it, or Turnrail, Hookturn, or his own.

### Lessons so far

7 entries in `LESSONS.md` (5 tools, 2 design).

### Files changed outside the product

None yet. (At P1 the kit's `tsconfig.json` will need `work` excluded, once TypeScript or scripts land there.)

### search_lessons

Run after the two surprises, not at the moment they happened, which missed the brief's order (my mistake). "certificate verify failed: certificate has expired (_ssl.c:1018)": total 0. "You are making too many requests to the API Wikimedia Commons": total 0, three partial hits, none the same problem. "garment on hanger front and side view photographs turn": L-1ZTV only, already read.
