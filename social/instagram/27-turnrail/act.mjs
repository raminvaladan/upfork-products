// Turnrail, the Ostrel store, light, at phone size (390 × 870 at 2x, the phone scene's screen): two drags along the
// rail, the pieces turning to face you as they pass the front; a finger resting on a waiting piece, whose paper
// swing tag unfurls with its price; a tap on the piece in front, which flies off its hook into the detail sheet; a
// size, and Add to bag, the piece flying into the bag button.
//
// The page is Turnrail's own web export (React Native Web), driven with mouse events: a held button is a finger on
// the rail, a hover is a finger resting on a piece. The pointer is drawn as a fingertip (`look: "touch"`), on the
// glass only while it rests, presses or drags.

// the detail sheet's chips come last in the page, after the card's under the rail; a name may go on ("Medium, 2 left")
const SIZE = (name) => ({ role: "radio", name: `^${name}`, last: true });

export const pointer = {
  look: "touch",
  start: [305, 262],
  steps: [
    // the page's own mouse is at 0, 0 until the first move: it is brought to the finger before it presses
    { at: 2.4, to: [305, 262], dur: 0.3 },
    // the first drag, under the title: from the front piece leftwards, slowing to a rest so nothing is flicked
    { at: 2.75, down: true },
    { at: 2.85, to: [85, 266], dur: 1.5 },
    { at: 4.45, up: true },
    // the second, shorter, once the camera is close: one more piece
    { at: 5.2, to: [300, 262], dur: 0.35 },
    { at: 5.65, down: true },
    { at: 5.75, to: [185, 264], dur: 1.0 },
    { at: 6.85, up: true },
    // resting on a waiting piece in the bunch on the right: its swing tag unfurls
    { at: 7.3, to: [332, 300], dur: 0.45 },
    // a tap on the piece in front: it flies off its hook into the detail sheet
    { at: 9.0, to: [195, 250], click: true, dur: 0.45 },
    { at: 10.7, to: SIZE("Medium"), click: true, dur: 0.45 },
    { at: 11.7, to: { role: "button", name: "^Add to bag", last: true }, click: true, dur: 0.45 },
  ],
};
