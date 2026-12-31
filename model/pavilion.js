/* ------------------------------------------------------------
   HOW THE PAVILION MOVES
   Used by apart.js (the one that moves as you scroll) and
   model.js (the full screen view). Lengths are in metres:
   [along the building, across it, up]. The train tracks are on the minus side of "across".
   { turn: 90 } turns every panel of a wall around its own middle.
   ------------------------------------------------------------ */
const DOWN = -7.3;                            // how far a board travels from the top of its tower to where people paint it
const CLOSED = { turn: 90 }, OPEN = { turn: -90 };

export default {
  spring: { stiffness: 90, damping: 22 },     // the weight. Lower damping = more bounce
  turn: [32, 48],                             // where you stand at the start and at the end, in degrees around
  height: [20, 24],                           // the same, in degrees up

  // Where things are before the first step. In the Rhino file the walls are open and the boards are up.
  begin: { 'walls-left': CLOSED, 'walls-right': CLOSED, boards: [0, 0, DOWN] },

  // What moves at each step. The steps match the lines of the <ol> on the page, after the first. The last line is what stays.
  steps: [
    { 'walls-left': OPEN, 'walls-right': OPEN },
    { boards: [0, 0, -DOWN] },
    { 'walls-left': [0, 3.4, 0], 'walls-right': [0, -3.4, 0], 'ends-front': [-2.6, 0, 0], 'ends-back': [2.6, 0, 0] },
    { boards: [0, -3, 0] },
    { towers: [0, 0, 3.6], rack: [0, 0, 3.6], boards: [0, 0, 3.6] },
  ],

  // The full screen view: where you first stand (degrees around, degrees up, metres back), the height you look at, and its buttons.
  start: { turn: 32, height: 18, distance: 40, middle: 4.6 },
  buttons: [
    { name: ['Open the walls', 'Close the walls'], move: { 'walls-left': OPEN, 'walls-right': OPEN } },
    { name: ['Raise the boards', 'Lower the boards'], move: { boards: [0, 0, -DOWN] } },
  ],
};
