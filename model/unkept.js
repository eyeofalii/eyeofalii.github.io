/* ------------------------------------------------------------
   HOW THE UNKEPT ARCHIVE MOVES
   Used by apart.js (the one that comes apart as you scroll) and
   model.js (the full screen view). Lengths are in metres:
   [along the building, across it, up].
   ------------------------------------------------------------ */
export default {
  spring: { stiffness: 90, damping: 22 },     // the weight. Lower damping = more bounce
  turn: [34, 50],                             // where you stand at the start and at the end, in degrees around
  height: [30, 22],                           // the same, in degrees up

  // What moves at each step. The steps match the lines of the <ol> on the page, after the first. The last line is what stays.
  steps: [
    { roof: [0, 0, 13], fascia: [0, 0, 13] },
    { rails: [0, 0, 8.8] },
    { 'louvres-left': [0, -5, 0], 'louvres-right': [0, 5, 0] },
    { 'windows-left': [0, -2.4, 0], 'glass-left': [0, -2.4, 0], 'windows-right': [0, 2.4, 0], 'glass-right': [0, 2.4, 0],
      'windows-front': [-3, 0, 0], 'glass-front': [-3, 0, 0], 'windows-back': [3, 0, 0], 'glass-back': [3, 0, 0] },
    { contents: [0, 0, 4.6] },
    { floor: [0, 0, 2] },
  ],

  // The full screen view: where you first stand (degrees around, degrees up, metres back), the height you look at, and its buttons.
  start: { turn: 38, height: 32, distance: 49.7, middle: 1.5 },
  buttons: [
    { name: ['Take the roof off', 'Put the roof back'], hide: ['roof'] },
  ],
};
