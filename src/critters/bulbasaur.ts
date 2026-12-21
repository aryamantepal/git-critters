import { defineKanto, SHARED_COLOURS } from "./kanto.ts";
import type { FormSpec } from "./kanto.ts";

const BULBASAUR: FormSpec = {
  name: "Bulbasaur",
  emitter: [11, 0],
  marks: [8, 12],
  layers: [
    {
      x: 4,
      y: 0,
      art: `
......lll.....
....llllLll...
...lllLllllL..
..llllLlllllL.
..llLlllllLlL.
..llLllllllll.
...lLllllLll..
....llllLll...`,
    },
    {
      x: 0,
      y: 6,
      art: `
.............bbbbbbbbb...
............bbbbbbbbbbbb.
...bbbbbbbbbbbbbbbbbbbbbb
..bbbbbbbbbbbsbbbbbWEbbbb
.bbbbbbbbbbbbbbbbbbEEbbbb
.bbbbbsbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbboooooob
bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbb..
..bbbbb.bbbbbbbbbbbbbb...
..bbbb...bbbb...bbbbb....
..bbb....bbb.....bbbb....`,
    },
  ],
};

const IVYSAUR: FormSpec = {
  name: "Ivysaur",
  emitter: [11, 3],
  marks: [10, 14],
  layers: [
    {
      x: 2,
      y: 2,
      art: `
.....lll..lll.....
...lllllllllllll..
.lllllLlpplllllll.
llLllllpPpplllLlll
.llllppPPPppllll..
..lllLlpppllLlll..
...llllllllllll...`,
    },
    {
      x: 0,
      y: 8,
      art: `
................bbbbbbbbbb..
..............bbbbbbbbbbbbb.
....bbbbbbbbbbbbbbbbbbbbbbbb
...bbbbbbbbbbsbbbbbbbbWEbbbb
..bbbbbbbbbbbbbbbbbbbbEEbbbb
.bbbbbbsbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbboooooob
bbbbbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbb.bbbbbbbbbbbbbbb...
..bbbbbb...bbbbb...bbbbbb...
..bbbbb....bbbb.....bbbbb...
..bbbb.....bbb......bbbb....`,
    },
  ],
};

const VENUSAUR: FormSpec = {
  name: "Venusaur",
  emitter: [17, 2],
  marks: [14, 20],
  layers: [
    {
      x: 2,
      y: 11,
      art: `
.....................bbbbbbbbbbbb..
...................bbbbbbbbbbbbbbb.
.....bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
...bbbbbbbbbbbbbbbbbbbbbbbbbWEbbbbb
..bbbbbbbbsbbbbbbbbbbbbbbbbbEEbbbbb
.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbsbbbbbbbbbboooooooob
bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.
bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb..
.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb...
..bbbbbbbbbb.bbbbbbbbbbbbbbbbbb....
..bbbbbbbbb...bbbbbbb..bbbbbbbb....
..bbbbbbbb....bbbbbb....bbbbbbb....
..bbbbbbb.....bbbbb.....bbbbbb.....
.bbbbbbbb....bbbbbb....bbbbbbb.....`,
    },
    {
      x: 2,
      y: 8,
      art: `
.....LLL...............LLL.....
...LLlllLL...........LLlllLL...
.LLllllllLL.........LLllllllLL.
LLllllllllLLL.....LLLllllllllLL
.LLllllllllLLLLLLLLLllllllllLL.
...LLLLllllllllllllllllLLLLL...`,
    },
    {
      x: 9,
      y: 2,
      art: `
....ppp..ppp....
..pppPpppPppp...
.ppPPppuuppPPpp.
ppPpppuuuupppPpp
.pppPppuuppPpp..
..ppppPppPppp...
....pp...pp.....
.....ssssss.....
....ssssssss....`,
    },
  ],
};

const COLOUR_NAMES = [...SHARED_COLOURS, "skin", "spot", "leaf", "leafLo", "petal", "petalLo", "pollen"] as const;

const fixed = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };

export const bulbasaur = defineKanto({
  id: "bulbasaur",
  name: "Bulbasaur",
  blurb: "Bulbasaur, then Ivysaur, then Venusaur. Leaves drift off its back, and once a loop it lets fly a flurry of them.",
  alt: "Animated pixel art of Venusaur walking back and forth with leaves drifting off its flower and sending out a flurry of leaves",
  effect: "grass",
  stages: [BULBASAUR, BULBASAUR, IVYSAUR, VENUSAUR],
  colourNames: COLOUR_NAMES,
  key: { b: "skin", s: "spot", l: "leaf", L: "leafLo", p: "petal", P: "petalLo", u: "pollen" },
  poster: 80,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed, energy: "#3f9e3a", mark: "#d86a9a", skin: "#70c8a8", spot: "#3e8a70", leaf: "#58b048", leafLo: "#3a8a30", petal: "#f08898", petalLo: "#d05870", pollen: "#f8d050" },
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed, energy: "#3f9e3a", mark: "#d89a00", skin: "#a8d860", spot: "#6a9a30", leaf: "#88c048", leafLo: "#5a9028", petal: "#f8b070", petalLo: "#d88040", pollen: "#f8e070" },
    },
  ],
});
