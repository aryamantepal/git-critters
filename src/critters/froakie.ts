import { defineKanto, SHARED_COLOURS } from "./kanto.ts";
import type { FormSpec } from "./kanto.ts";

const FROAKIE_HEAD = `
...yyy.....yyy...
..yyyyy...yyyyy..
..yyWEy...yyWEy..
.byyEEybbbyyEEyb.
bbbyyybbbbbyyybbb
bbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbb
.bbooooooooooobb.
..bbbbbbbbbbbbb..`;

const FROAKIE_FOAM = `
..ff..fff..fff..ff.
.ffffffffffffffffff
ffFfffFffffFfffFfff
.fff.ffff.ffff.fff.`;

const FROAKIE: FormSpec = {
  name: "Froakie",
  emitter: [20, 7],
  marks: [8, 14],
  layers: [
    {
      x: 1,
      y: 11,
      art: `
...bbbbbbbbbb.....
..bbbbbbbbbbbb....
.bbbbbbbwwwwbb....
bbbbbbbwwwwwbb....
bbBBbbbwwwwwbbb...
bbbbBbbwwwwwb.bb..
.bbbBbb.www...bb..
wwwwww.......wwww.`,
    },
    { x: 1, y: 8, art: FROAKIE_FOAM },
    { x: 3, y: 0, art: FROAKIE_HEAD },
  ],
  leap: {
    emitter: [23, 7],
    marks: [10, 14],
    layers: [
      {
        x: 0,
        y: 10,
        art: `
........bbbbbbbb....ww
.......bbbbbbbbbb.bbww
......bbbbbbwwwwbbbb..
.....bbbbbbwwwwwbb....
...bbbbbbbbwwwww......
..bbBbbb..............
.bbb..................
wwb...................
ww....................`,
      },
      { x: 4, y: 8, art: FROAKIE_FOAM },
      { x: 6, y: 0, art: FROAKIE_HEAD },
    ],
  },
};

const FROGADIER_HEAD = `
.....ff...........
...ffffff..yyy....
..ffFfffffyyyyy...
.ffffbbbbbyyWEy...
.bbbbbbbbbyyEEybb.
bbbbbbbbbbbyyybbbb
bbbbbbbbbbbbbbbbbb
bbbbbbbooooooooob.
.bbbbbbbbbbbbbbb..
..bbbbbbbbbbbb....`;

const FROGADIER_FOAM = `
...fff..ffff.fff.
.fffffffffffffff.
fffFfffFfffFfffff
ffffffffffffffff.
.ff..fff..fff....`;

const FROGADIER: FormSpec = {
  name: "Frogadier",
  emitter: [23, 7],
  marks: [11, 17],
  layers: [
    {
      x: 1,
      y: 13,
      art: `
.....bbbbbbbbb......
....bbbbbbbbbbbb....
....bbbbbwwwwbbbb...
....bbbbwwwwwb.bbb..
...bbbbbwwwwwb..bb..
.bbbbbbbbwwwwb..bb..
bbbbbbbbbbwwbbb.ww..
bbbBBbbb.bbbbbbb....
.bbbbBbb..bbBbbb....
..bbbbb....bbbb.....
..bbb.......bbb.....
.wwwww......wwwww...`,
    },
    { x: 3, y: 10, art: FROGADIER_FOAM },
    { x: 4, y: 0, art: FROGADIER_HEAD },
  ],
  leap: {
    emitter: [29, 7],
    marks: [15, 16],
    layers: [
      {
        x: 0,
        y: 12,
        art: `
..........bbbbbbbbb....ww
.........bbbbbbbbbbb.bbww
........bbbbbbwwwwbbbbb..
.......bbbbbbwwwwwbbb....
.....bbbbbbbwwwwwb.......
...bbbbbbbbbbwwww........
..bbbbBbb..bbbb..........
.bbbb.......bbbb.........
bbb..........bb..........
wwb.........ww...........
ww.......................`,
      },
      { x: 7, y: 10, art: FROGADIER_FOAM },
      { x: 9, y: 0, art: FROGADIER_HEAD },
    ],
  },
};

const GRENINJA_HEAD = `
nn................
nnnn......nn......
.nnnnn...nnnn.....
..nnnnnnnnnnnn....
...nnnnnnnnnnnnn..
..nnnnnnnnnnnnnnn.
.nnnnnnnnnrrWEnnnn
.nnnnnnnnnnrrEnccc
.nnnncccccccccccc.
..ncccccccccccc...`;

const GRENINJA_SCARF = `
..tttttttttttt..
tttttttttttttttt
tttTTTttttTTTttt
.tttttttttttttt.`;

const GRENINJA: FormSpec = {
  name: "Greninja",
  emitter: [28, 13],
  marks: [18, 20],
  layers: [
    {
      x: 0,
      y: 11,
      art: `
........ttt
.....tttttt
..ttttttt..
tttttT.....
ttt........`,
    },
    {
      x: 4,
      y: 14,
      art: `
.......nnnnnnnnn.........
......nnnnnnnnnnnnn......
.....nnnnncccccnnnnnn....
....nnnnncccccccn.nnnn...
....nnnnncccccccn..nnn...
...nnnnnnncccccnn..nnn...
.nnnnnnnnnncccnnnn.nnn...
nnnnnnnnnnnnnnnnnnn.cc...
nnnssnnnnn.nnnnssnnncc...
nnsssssnn...nnssssnnn....
.nnssnnnn...nnnssnnnn....
..nnnnnn.....nnnnnnn.....
...nnnn........nnnn......
..nnnn..........nnn......
.ccccccc.......ccccccc...`,
    },
    { x: 9, y: 11, art: GRENINJA_SCARF },
    { x: 9, y: 1, art: GRENINJA_HEAD },
  ],
  leap: {
    emitter: [36, 12],
    marks: [22, 18],
    layers: [
      {
        x: 0,
        y: 4,
        art: `
tt............
tttt..........
.ttttttt......
...Tttttttt...
......ttttttt.
.........ttttt`,
      },
      {
        x: 1,
        y: 13,
        art: `
..............nnnnnnnnn......cc.
.............nnnnnnnnnnnnnnnncc.
............nnnncccccnnnnnnnn...
..........nnnnncccccc...........
.......nnnnnnncccccnn...........
....nnnnnnnnnnnccnnnnn..........
...nnnssnnnnn..nnnssnnn.........
..nnnssssnn.....nnsssnn.........
.nnnnssnnn.......nnnnn..........
.nnnnn..........nnnn............
nnnn...........nnn..............
ccn...........cccc..............
cc..............................`,
      },
      { x: 13, y: 10, art: GRENINJA_SCARF },
      { x: 14, y: 0, art: GRENINJA_HEAD },
    ],
  },
};

const COLOUR_NAMES = [...SHARED_COLOURS, "skin", "skinLo", "pale", "foam", "foamLo", "iris", "navy", "cream", "scarf", "scarfLo", "crest", "red"] as const;

const fixed = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };

export const froakie = defineKanto({
  id: "froakie",
  name: "Froakie",
  blurb: "Froakie, then Frogadier, then Greninja. Hops everywhere, and once a loop leaps to throw a Water Shuriken.",
  alt: "Animated pixel art of Greninja hopping back and forth, leaping into the air and throwing a Water Shuriken",
  effect: "water",
  gait: "hop",
  stages: [FROAKIE, FROAKIE, FROGADIER, GRENINJA],
  colourNames: COLOUR_NAMES,
  key: { b: "skin", B: "skinLo", w: "pale", f: "foam", F: "foamLo", y: "iris", n: "navy", c: "cream", t: "scarf", T: "scarfLo", s: "crest", r: "red" },
  poster: 42,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed, energy: "#3a8fd8", mark: "#e8602a", skin: "#68b0e0", skinLo: "#4080b8", pale: "#e8f4fa", foam: "#f4f8ff", foamLo: "#b8c8e0", iris: "#f8d840", navy: "#3a62a0", cream: "#f8ecb0", scarf: "#e888a0", scarfLo: "#b85c78", crest: "#88c8e8", red: "#e04850" },
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed, energy: "#3a8fd8", mark: "#d86a9a", skin: "#70c8d0", skinLo: "#4898a8", pale: "#f0f8f0", foam: "#fff4e8", foamLo: "#d8c0b0", iris: "#f8a048", navy: "#383844", cream: "#f0f0f0", scarf: "#d84048", scarfLo: "#982838", crest: "#8890a0", red: "#f06050" },
    },
  ],
});
