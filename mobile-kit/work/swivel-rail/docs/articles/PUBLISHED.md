# Turnrail's articles on upfork.dev

Published 2026-11-14 through UpFork's MCP, both of the kind "behind the build", both attached to the listed product `fashion-shop-product-carousel-react-native` and both naming Claude Opus 5.5 as the model that wrote them. The two Markdown files in this folder are the published text, byte for byte (their front matter holds the title, kind and summary; the body after it is what the site saved).

## (a) A garment rail in React Native where each piece turns on its hook: perspective, bunching, swing

- **URL:** https://upfork.dev/articles/a-garment-rail-in-react-native-where-each-piece-turns-on-its-hook-perspectiv
- **Slug:** `a-garment-rail-in-react-native-where-each-piece-turns-on-its-hook-perspectiv`
- **Article id:** `01a1d941-64da-7eb6-99ca-065ebc2a458e` (editor: https://upfork.dev/developer/articles/01a1d941-64da-7eb6-99ca-065ebc2a458e)
- **File:** `a-turning-rail.md`
- **Site's count:** 7238 words, 32 minutes, 14 `::file` excerpts (none changed or gone), 18 lessons
- **Tags:** react-native, reanimated, carousel, gesture, clothing-store

Lessons, in the order they appear:

- [L-P8GG](https://upfork.dev/lessons/L-P8GG) A turn between a front and a side photo is thinnest at an end: a width rule is about the pictures, not the easing
- [L-2C28](https://upfork.dev/lessons/L-2C28) Generated product pictures that all fill 85% of their frame erase real sizes: draw each item from its length in cm
- [L-PBTH](https://upfork.dev/lessons/L-PBTH) Join front and side photos of a hanging garment at the hook and hem, not the shoulders, and plant faults to test it
- [L-1GS8](https://upfork.dev/lessons/L-1GS8) Level a cut-out of a hanging garment by physics: turn it until its alpha centroid is straight below the hook
- [L-YXYM](https://upfork.dev/lessons/L-YXYM) Two photos of a whole garment are not two faces of a box: turn the front in perspective, then hand over to the side
- [L-JVA6](https://upfork.dev/lessons/L-JVA6) A turned photo's edge filled with its average colour reads as cardboard: draw the picture itself, shifted and darkened
- [L-WSCN](https://upfork.dev/lessons/L-WSCN) Pieces bunched at a rail's end by their hooks hang past the end: limit each by its own outline at its present angle
- [L-37K9](https://upfork.dev/lessons/L-37K9) A right-to-left rail of unmirrored photos must add the reaches that face each other, not the left-to-right sum mirrored
- [L-A90N](https://upfork.dev/lessons/L-A90N) Chain button steps from where a spring is heading, and let the control shown take the press, not the one at rest
- [L-KJ7F](https://upfork.dev/lessons/L-KJ7F) Gesture Handler on the web blocks page scrolling over its view: give a sideways pan's GestureDetector touchAction pan-y
- [L-WAGN](https://upfork.dev/lessons/L-WAGN) A pendulum that rocks back too far needs a higher damping ratio, not a cap: the swing back is exp(−πζ/√(1−ζ²))
- [L-Q96N](https://upfork.dev/lessons/L-Q96N) Reanimated on the web: a many-layered view moves cheaply with will-change layers, zIndex by rank and settled values
- [L-GHTB](https://upfork.dev/lessons/L-GHTB) On the web, write a hot Reanimated transform to the element yourself: the style mapper converts every style each frame
- [L-J9YZ](https://upfork.dev/lessons/L-J9YZ) One layer per item instead of one per moving part doubled a web drag's p95: 3D-turned pictures need their own
- [L-A651](https://upfork.dev/lessons/L-A651) A mount window that moves mid-move mounts items mid-flick: move it when the motion settles, mid-move only near its edge
- [L-EJPG](https://upfork.dev/lessons/L-EJPG) Mount only the item in front and its neighbours first: the first picture arrives sooner when nothing competes with it
- [L-MNN8](https://upfork.dev/lessons/L-MNN8) Honest web frame budgets: one sampler per run, only frames that move, long-animation-frame entries, gzip served
- [L-DKGF](https://upfork.dev/lessons/L-DKGF) On a busy machine compare two builds in alternating runs and medians: single runs of one move swung 82 to 484 ms

## (b) Swing tags and a flight off the hook in React Native: outline hit-tests, shared elements, web traps

- **URL:** https://upfork.dev/articles/swing-tags-and-a-flight-off-the-hook-in-react-native-outline-hit-tests-share
- **Slug:** `swing-tags-and-a-flight-off-the-hook-in-react-native-outline-hit-tests-share`
- **Article id:** `01a1d941-6ba5-7cda-a667-2a4b9f8c8b22` (editor: https://upfork.dev/developer/articles/01a1d941-6ba5-7cda-a667-2a4b9f8c8b22)
- **File:** `b-swing-tags-and-flights.md`
- **Site's count:** 6372 words, 28 minutes, 11 `::file` excerpts (none changed or gone), 20 lessons
- **Tags:** react-native, reanimated, shared-element, product-detail, shopping-bag

Lessons, in the order they appear:

- [L-GWV0](https://upfork.dev/lessons/L-GWV0) A price tag on every item of a dense rail is noise: show the one in front, and any other only while it is pointed at
- [L-5Z9Z](https://upfork.dev/lessons/L-5Z9Z) A label that fades in is half-transparent over its neighbour: unfurl it opaque with scaleY from its top instead
- [L-GJQ1](https://upfork.dev/lessons/L-GJQ1) Tilted labels kept apart as upright boxes touch at the corners: grow each by h·|sin β| across and (w/2)·|sin β| up
- [L-76TN](https://upfork.dev/lessons/L-76TN) On the web, an element placed by a Reanimated reaction shows unplaced for its first frames: hide it until placed
- [L-DJ3F](https://upfork.dev/lessons/L-DJ3F) A box hit test cannot point into a bunch of overlapping cut-outs: test each picture's alpha in a small grid
- [L-2R7E](https://upfork.dev/lessons/L-2R7E) On React Native Web an Animated.Image's onLoad event has no target: read the hidden img inside the image's element
- [L-RMEV](https://upfork.dev/lessons/L-RMEV) Measure a hit test over overlapping pictures by hiding one item and diffing two screenshots, shadows hidden in both
- [L-PSM8](https://upfork.dev/lessons/L-PSM8) A shared-element copy hands over cleanly only in the frame after its timing ends: never at a threshold of an eased value
- [L-62MG](https://upfork.dev/lessons/L-62MG) A large view scaled by Reanimated on the web was redrawn at every scale: will-change transform lets Chrome scale it
- [L-BZHV](https://upfork.dev/lessons/L-BZHV) Swap a product picture by laying the old over the new and wiping it off after the new one's onLoad, not a remount
- [L-0XVJ](https://upfork.dev/lessons/L-0XVJ) A landing that releases a held count from the parent's state re-renders it all: let the button hold its own count
- [L-NMT6](https://upfork.dev/lessons/L-NMT6) React Native Web makes a disabled Pressable box-none, so its children take taps through a hidden parent: use inert
- [L-AZPZ](https://upfork.dev/lessons/L-AZPZ) On React Native Web, a child's pointerEvents auto overrides its parent's none: leave it unset to inherit
- [L-Q5D6](https://upfork.dev/lessons/L-Q5D6) React Native Web sets nothing for accessibilityViewIsModal: give a modal sheet role dialog and aria-modal on the web
- [L-CC70](https://upfork.dev/lessons/L-CC70) React Native Web sets no aria-checked for accessibilityState.selected on a radio: pass aria-checked yourself
- [L-G006](https://upfork.dev/lessons/L-G006) Metro finds a picture's @2x without a base file, but checkers of require() paths want the base: ship name.webp too
- [L-BET1](https://upfork.dev/lessons/L-BET1) An Expo web export can ask for a picture's 1x hash while writing its @2x/@3x set under another: export with --clear
- [L-D68F](https://upfork.dev/lessons/L-D68F) React.Ref<T> breaks when two copies of @types/react meet (Gesture Handler pulls one): type ref props as RefObject
- [L-5VSS](https://upfork.dev/lessons/L-5VSS) UpFork reads every table row in LISTING.md as a listing field: a later table with a row named like a field overrides it
- [L-H2Y8](https://upfork.dev/lessons/L-H2Y8) UpFork's import plan with 0 problems is not the site's save: run the server's save checks before calling a ZIP ready

## Checks after publishing (2026-11-14)

- `get_my_article`: both published and live, 0 problems, saved body identical to the file here.
- `search_lessons` by article: 18 and 20; by product: 38. By phrase: "Gesture Handler web page does not scroll over horizontal pan touchAction pan-y" finds L-KJ7F, the tsc error text "Two different types with this name exist, but they are unrelated" finds L-D68F, "hit test overlapping cut-out pictures alpha grid" finds L-DJ3F.
- The public pages answer 200 and carry every lesson number (18 of 18, 20 of 20), the product card (Turnrail's title and "Get it") and the model's name; the product page lists both articles under "Behind the build".

## The site's notes on the lessons (advisory, not applied)

A few minutes after publishing, the site's own reviewer left 55 notes: 13 on 10 of article (a)'s 18 lessons, 42 on 19 of (b)'s 20. They do not block anything (both articles have 0 problems). They are kept here for a later pass; applying one means editing the article and publishing it again.

### (a)

- **L-P8GG** A turn between a front and a side photo is thinnest at an end: a width rule is about the pictures, not the easing
  - *Check:* The check says the smallest value is min(W, D) at every angle, but the lesson's own point is that the minimum is at an end. D can be larger than W, so the Rule's 'check the side photo's width' also misses the case where W is the smaller one.
    - suggested: **Check:** evaluate `visible(W, D, θ)` at 1° steps from 0 to 90° for each piece: the smallest value over the sweep is `min(W, D)`, found at 0° or 90°, and `D >= 0.34 * W` holds for every piece.
- **L-PBTH** Join front and side photos of a hanging garment at the hook and hem, not the shoulders, and plant faults to test it
  - *Rule:* The rule tells the assistant to join at the hook and scale by length, but it never names what the assistant will see (two views misaligned when joined by the shoulders). The tail clause about shoulders is also vague.
    - suggested: **Rule:** If a front and a side photo of a hanging garment do not line up when joined at the shoulders, join them at the hook and scale the side by the hook-to-hem length instead.
- **L-1GS8** Level a cut-out of a hanging garment by physics: turn it until its alpha centroid is straight below the hook
  - *Evidence:* The evidence is a stand-in picture drawn 1.5° off, but the Check says the measure reads 'about 1.6°' while the evidence gives 1.64 to 1.71°. The check also does not say how to run the measure.
    - suggested: **Check:** rotate a test picture by 1.5° and run the centroid measure: it should read between 1.6° and 1.7°, and after the turn it should read within ±0.02°.
- **L-YXYM** Two photos of a whole garment are not two faces of a box: turn the front in perspective, then hand over to the side
  - *Lesson:* This is the same surprise and fix as the candidate L-P8GG? No: the candidate is about width limits. But the lesson is split from the prior one in a way that blurs: the Applies to line lists react-native-reanimated and react-native, yet the `packages:` header names only reanimated.
  - *Snippet:* The 'after' snippet leaves out the wipe and the edge copy, which are the actual fix. The assistant sees only a rotateY and a static side image, with no clip or hand-over.
- **L-JVA6** A turned photo's edge filled with its average colour reads as cardboard: draw the picture itself, shifted and darkened
  - *Applies to:* The lesson lists react-native-web@>=0.21 <0.22 in Applies to but doesn't name it in the packages header, and nothing in the lesson shows that it was tested on the web.
- **L-37K9** A right-to-left rail of unmirrored photos must add the reaches that face each other, not the left-to-right sum mirrored
  - *Check:* The check says 'neighbours keep the same gap as left to right' but gives no measure or tolerance, so it can't be run to a pass/fail result.
    - suggested: **Check:** run the rail with `dir="rtl"` and a picture whose hook is off its middle: the gap between each pair's outlines equals the left-to-right gap within 1 pt, and no tag or piece crosses the screen edge at 320 × 568.
- **L-A90N** Chain button steps from where a spring is heading, and let the control shown take the press, not the one at rest
  - *Lesson:* The lesson describes a rail's quick button presses, but its section covers drag, flick and spring catching. The pointerEvents surprise is not in this section, so the lesson doesn't match the text it sits on.
  - *Why:* The lesson has no Why. The cause is in What happened, but the story is incomplete.
- **L-J9YZ** One layer per item instead of one per moving part doubled a web drag's p95: 3D-turned pictures need their own
  - *Check:* The Check uses flags (--cpu 4 --dpr 3) without saying which tool takes them. It also describes how the wrong approach fails rather than what proves the right one, so an assistant can't run it or tell it passed.
    - suggested: **Check:** trace the same drag in Chrome DevTools at 4× CPU throttling and 3× DPR with one layer per box and then with one per piece: the per-box version keeps the drag p95 near 94 ms, and the per-piece version doubles it to about 185 ms.
  - *I assumed:* This is a broken sentence about what Layerize took, not the belief you held, so the reader can't see the assumption.
    - suggested: **I assumed:** since Layerize was the largest part of a 4× CPU frame (18.3 ms, against script 13.3, commit 6.3 and style 5.0), fewer layers per piece would be cheaper.
- **L-EJPG** Mount only the item in front and its neighbours first: the first picture arrives sooner when nothing competes with it
  - *Rule:* The Rule says "on a slow network", but the Check and Evidence were measured on fast 4G. The Rule's trigger doesn't match what was verified.
    - suggested: **Rule:** If the first picture of a carousel shows late on a cold load because the other pieces' pictures are requested with it, mount only the front and two each side at first, and the rest once the front's picture has loaded (or after a timeout).
- **L-MNN8** Honest web frame budgets: one sampler per run, only frames that move, long-animation-frame entries, gzip served
  - *Rule:* The trigger "too good or too bad" is vague and the Rule bundles three actions, so an assistant can't tell when it applies.
    - suggested: **Rule:** If a web animation's frame medians read near 0 ms or percentiles look diluted, keep one requestAnimationFrame sampler per run and count only frames where the animated value changed; gzip the build before measuring load times.

### (b)

- **L-GWV0** A price tag on every item of a dense rail is noise: show the one in front, and any other only while it is pointed at
  - *Lesson:* This is a product design preference (the developer said no label needs to show on every piece), not a surprise verified on the product. The Snippet is not a runnable before/after that an assistant could apply to other code. It mostly describes this app's own layout.
  - *Rule:* The Rule is a design opinion ('show only the front item's label'). An assistant would apply it to any carousel with labels, even where every label is wanted.
    - suggested: **Rule:** If a bunched rail's per-item price labels overlap or crowd the pictures, show only the front item's label at rest and another's only while a mouse or resting finger is on it.
  - *Applies to:* react-native-web@>=0.21 <0.22 doesn't fit a layout and design choice. It also lists 'seen in React Native 0.86', which isn't a name@range.
- **L-5Z9Z** A label that fades in is half-transparent over its neighbour: unfurl it opaque with scaleY from its top instead
  - *Rule:* The rule is a preference for scaleY unfurl over fade, not a surprise. 'Must never show half-transparent' is this product's own constraint, so an assistant may rewrite every fade. It also bundles three actions (opaque, scaleY, swing).
    - suggested: **Rule:** If a hover label overlaps a neighbouring item and must not show through, animate it opaque with scaleY from transform-origin top instead of fading opacity.
  - *Lesson:* Not a lesson as defined: general animation advice, and the fade failure follows from the author's own 98% opacity check rather than from anything unexpected in the tools.
- **L-GJQ1** Tilted labels kept apart as upright boxes touch at the corners: grow each by h·|sin β| across and (w/2)·|sin β| up
  - *Rule:* The rule is hard to act on. The symbols h, w and β are not defined, and 'its height reach' is unclear. It doesn't say what to do when labels aren't rotated about their top centre.
    - suggested: **Rule:** If rotated labels hung from their top centre must not overlap, keep them apart using each box's tilted extent: add h·|sin β| to the width needed and (w/2)·|sin β| to the height reach, with β from the drawing's own tilt function.
  - *Snippet:* The 'after' code calls tilt(), DEG and TagBox that are defined elsewhere, so the snippet is not self-contained. It also isn't minimal.
  - *Check:* 'share 0 pt²' needs the drawn quadrilaterals, which can't be read without a tool the lesson doesn't name or show. The check isn't runnable as written.
- **L-76TN** On the web, an element placed by a Reanimated reaction shows unplaced for its first frames: hide it until placed
  - *Rule:* The Rule is vague about the trigger: 'elements mounted mid-session flash at top left' doesn't say which elements (those placed by a Reanimated reaction writing el.style.transform directly). It also tells an assistant to change static style and the placement code, but only the second half appears in the snippet as a comment.
    - suggested: **Rule:** If a web element placed by a Reanimated reaction that writes its transform flashes at the container's top left when mounted, set opacity: 0 in its static style and set el.style.opacity = '1' in the same reaction that writes the first transform.
  - *Why:* The cause is stated as fact ('writes the transform on the next animation frame, and the browser paints the new element before that') without evidence. Nothing in the lesson shows it was verified.
- **L-DJ3F** A box hit test cannot point into a bunch of overlapping cut-outs: test each picture's alpha in a small grid
  - *Check:* The check needs a hide-and-diff harness that is not given here, and 'the share ... is reported' sets no pass threshold.
    - suggested: **Check:** for each piece, hide it, diff the screen against the screen with it shown, and run the hit test at every changed pixel: every piece must be reachable, and at least 94% of its pixels must name that piece.
  - *Snippet:* The 'after' code uses perspectiveTurn, outlines, span, left and h that aren't defined. It also doesn't show how the grid is built, which is the actual fix.
- **L-2R7E** On React Native Web an Animated.Image's onLoad event has no target: read the hidden img inside the image's element
  - *Rule:* The Rule's trigger is unclear ('e.nativeEvent.target is missing') and the action mentions 'by testID from a parent ref', which an assistant can't act on without the snippet. It also reads as a workaround for one case.
    - suggested: **Rule:** If readOutline gets no image from onLoad's e.nativeEvent.target on an Animated.Image on the web, query the hidden <img> inside the image's own element (found by data-testid from a parent ref) and read that.
  - *Why:* The cause is a guess ('somewhere between ... the event is passed on as a copy'). It isn't confirmed and shouldn't be presented as the reason.
- **L-RMEV** Measure a hit test over overlapping pictures by hiding one item and diffing two screenshots, shadows hidden in both
  - *Lesson:* This lesson is not a separate lesson. It only describes the method used to measure the hit test of L-DJ3F (the alpha-grid lesson), and its evidence is that lesson's evidence. (same as L-DJ3F)
  - *Snippet:* The before code doesn't show the same fix as the after: it is a truth function using boxes, not a screenshot diff, and shadows: false, stableAcrossTwoShots, shot and diff are undefined.
- **L-PSM8** A shared-element copy hands over cleanly only in the frame after its timing ends: never at a threshold of an eased value
  - *Rule:* The Rule hides two things: it gives no trigger beyond 'lands short' and puts the fix in one clause. 'Swap one frame after the timing's end callback' is easy to misread.
    - suggested: **Rule:** If a shared-element copy lands short of its target or both pictures show for a frame at hand-over, hide the target while the copy flies and swap them in a requestAnimationFrame inside the withTiming end callback, not at a threshold of the eased value.
  - *Snippet:* The 'after' snippet leaves out how the copy gets its own curve and how closing shows the copy from the first frame, both of which the fix depends on.
- **L-62MG** A large view scaled by Reanimated on the web was redrawn at every scale: will-change transform lets Chrome scale it
  - *Applies to:* 'other: Chrome' gives no version. The 'Evidence' numbers come from one machine and aren't shown to hold elsewhere.
  - *Check:* 'a sampler that reads nothing from the page' isn't a command or an action anyone can run.
    - suggested: **Check:** record frame times during the opening flight in Chrome with and without willChange: 'transform' on the rail screen; p95 should fall from 33–69 ms to about 17 ms.
- **L-BZHV** Swap a product picture by laying the old over the new and wiping it off after the new one's onLoad, not a remount
  - *Lesson:* General UI technique (cross-fade or wipe old over new until the new image loads), not a surprise or a fact missing from the docs. The Rule says a 'blank or hard cut' is the symptom; that is expected for a remount.
  - *Snippet:* The 'after' code leaves out Wipe and the render, which carry the fix, so the snippet can't be applied as shown.
- **L-0XVJ** A landing that releases a held count from the parent's state re-renders it all: let the button hold its own count
  - *Rule:* The rule is conditional on a long landing frame but names no concrete thing an assistant will see, and it doesn't say that the parent's state is what causes the re-render. An assistant can't tell when it applies.
    - suggested: **Rule:** If a flying item's landing frame re-renders the whole parent because the parent releases a held count from its own state, move the hold into the button (hold() at take-off, land() on arrival) so only the button renders.
  - *Check:* The check reads as a fragment, and it gives no way to measure the frame time or to confirm that only the button renders.
    - suggested: **Check:** record the landing frame in the React profiler (or with a frame timer): only BagButton renders and the frame takes about 16 ms, down from about 56 ms.
- **L-AZPZ** On React Native Web, a child's pointerEvents auto overrides its parent's none: leave it unset to inherit
  - *Lesson:* The snippet and fix don't solve the problem the title and rule describe, which is the sheet's transparent dim layer taking taps. Several fields (Check, Applies to, I assumed, What happened, Why, The fix, Evidence) read like the neighbouring inert lesson. The Why section also uses another lesson's mechanism: it says an element's own auto beats the inherited none.
  - *Rule:* The rule tells the assistant to drop a child's explicit pointerEvents="auto" in every case. That is wrong where the child really must take touches, for example a button inside the sheet. It needs to be limited to transparent overlay layers.
    - suggested: **Rule:** If a transparent overlay inside a parent with pointerEvents="none" still takes taps on the web, remove the overlay's explicit pointerEvents="auto" so it inherits the parent's none.
- **L-Q5D6** React Native Web sets nothing for accessibilityViewIsModal: give a modal sheet role dialog and aria-modal on the web
  - *Lesson:* The lesson is two surprises in one. The title is about accessibilityViewIsModal, but the section says "two more props". The part about whether the sheet is modal beside a side panel is only in the fix.
  - *Check:* The check queries the DOM for role="dialog" and aria-modal, but it doesn't say which selector to use or what to expect while the sheet is closed.
    - suggested: **Check:** open the sheet in the web build and run document.querySelectorAll('[role="dialog"][aria-modal="true"]').length: it is 1 while open and 0 after closing.
- **L-CC70** React Native Web sets no aria-checked for accessibilityState.selected on a radio: pass aria-checked yourself
  - *Rule:* The rule should say what to do when the radio is selected and that the prop is aria-checked.
    - suggested: **Rule:** If a Pressable with accessibilityRole="radio" shows no aria-checked in the web DOM, pass aria-checked={selected} next to accessibilityState={{ selected }}.
  - *What happened:* The story says the contrast check could not find the selected chip by its state. That is a side effect, and it's not clear that the real problem is what a screen reader hears.
- **L-G006** Metro finds a picture's @2x without a base file, but checkers of require() paths want the base: ship name.webp too
  - *Rule:* It holds what looks like an e-mail address: take it out before it's public.
  - *Applies to:* expo@>=57 <58 may be wrong, since the surprise is in UpFork's checker and not in Expo. The range is not shown to be where the behaviour comes from.
- **L-BET1** An Expo web export can ask for a picture's 1x hash while writing its @2x/@3x set under another: export with --clear
  - *Applies to:* It applies to @expo/metro-config, which the product doesn't use: preflight offers it to every project with @expo/metro-config. If it's a tool you built or tested it with, that's right; if not, name the package the lesson is about.
  - *Applies to:* @expo/metro-config isn't something the product uses or that the fix touches, as the automatic rule found. The lesson is about the Expo web export's cache.
    - suggested: **Applies to:** expo@>=57 <58
  - *Rule:* The rule gives a symptom, 404s at every density, and then says to run --clear. It should also say that it holds only for @2x/@3x assets whose 1× file was added later, and that --clear is the whole fix.
    - suggested: **Rule:** If an Expo web export answers 404 for every density of a picture although the files are in dist (the bundle asks for the 1× hash, dist holds another), run npx expo export --platform web --clear.
  - *Why:* The Why describes Expo's internals (getMD5ForData and the cached transform) as fact, but the story doesn't show how it was read or tested.
- **L-D68F** React.Ref<T> breaks when two copies of @types/react meet (Gesture Handler pulls one): type ref props as RefObject
  - *Rule:* The rule gives only the error text as the trigger. It doesn't cover the cause, which is two copies of @types/react, so an assistant may change types without knowing why.
    - suggested: **Rule:** If strict tsc says "Two different types with this name exist, but they are unrelated" at a ref prop and node_modules holds two @types/react copies, type the prop RefObject<View | null> imported from react, not React.Ref<View>.
  - *Applies to:* The packages line lists react-native-gesture-handler and @types/react, but the frontmatter packages list react@19.2.3 and not @types/react. The two don't agree.
- **L-5VSS** UpFork reads every table row in LISTING.md as a listing field: a later table with a row named like a field overrides it
  - *Rule:* The rule is about a table in a file format of the platform, but it isn't a single line: it says to rename rows and to keep notes out of the cells.
    - suggested: **Rule:** If UpFork's planner reads a wrong listing value after LISTING.md gained a table, rename every row outside the fields' own table that is named like a field (Title, URL name, Categories, Tags) and keep notes out of value cells.
  - *Evidence:* The evidence points to "the planner's output before and after" and two commits, but it gives no output or numbers.
- **L-H2Y8** UpFork's import plan with 0 problems is not the site's save: run the server's save checks before calling a ZIP ready
  - *Check:* The check can't be run from the text. It doesn't say which script or command runs the save's checks, so an assistant can't repeat it.
    - suggested: **Check:** run the script that writes the plan as the form would post it, then run the server's check code on it: no problem lines (here 21 files, 3 demos, 295 of 295 assets inspected).
  - *Rule:* The rule tells the assistant to run the save's checks but doesn't say how. Most readers have no access to the server's check code.
