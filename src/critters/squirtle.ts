import { defineKanto, SHARED_COLOURS } from "./kanto.ts";
import type { FormSpec } from "./kanto.ts";

const SQUIRTLE: FormSpec = {
  name: "Squirtle",
  emitter: [21, 5],
  marks: [11, 11],
  layers: [
    {
      x: 0,
      y: 15,
      art: `
..www...
.wwwww..
wwwwww..
wwwvww..
.wwvwwww
..wwwwww
....www.`,
    },
    {
      x: 4,
      y: 7,
      art: `
.hhhhhh.....
hhhhhhhh....
hhhhhhhhh...
hhhhHhhhh...
hhhhhhhhh...
hhhHhhhhh...
hhhhhhhhh...
hhhhhhhhh...
.hhhhhhh....
..hhhhh.....`,
    },
    {
      x: 8,
      y: 0,
      art: `
...wwwwwww....
.wwwwwwwwwww..
wwwwwwwwwwWEw.
wwwwwwwwwwEEww
wwwwwwwwwwwwww
.wwwwwwwoooooo
..wwwwwwwwwww.
...qqqqqww....
..qqqqqqwww...
..qqqqqqq.ww..
..qqqqqqq.....
..qqqqqq......
..wwqqqqw.....
.wwww.www.....
.www...ww.....`,
    },
  ],
};

const WARTORTLE: FormSpec = {
  name: "Wartortle",
  emitter: [25, 8],
  marks: [14, 12],
  layers: [
    {
      x: 0,
      y: 14,
      art: `
..iiii....
.iiiiii...
iiixiiii..
iixiiiii..
.ixiiiiii.
..iiixiiii
...iiiiiii
....iiiii.`,
    },
    {
      x: 6,
      y: 8,
      art: `
.hhhhhhhh.....
hhhhhhhhhh....
hhhhhhhhhhh...
hhhhhHhhhhh...
hhhhhhhhhhh...
hhhHhhhhhhh...
hhhhhhhhhhh...
hhhhhhhhhhh...
.hhhhhhhhh....
..hhhhhhh.....`,
    },
    {
      x: 10,
      y: 0,
      art: `
.ii.........ii..
.iii.......iii..
..iiivvvvvii....
...vvvvvvvvvv...
.vvvvvvvvvvvvv..
vvvvvvvvvvvWEvv.
vvvvvvvvvvvEEvvv
vvvvvvvvvvvvvvvv
.vvvvvvvvvoooooo
..vvvvvvvvvvvvv.
...qqqqqqvvv....
..qqqqqqqqvvv...
..qqqqqqqqq.vv..
..qqqqqqqqq.....
..qqqqqqqq......
..vvqqqqqv......
.vvvvv.vvvv.....
.vvvv...vvv.....`,
    },
  ],
};

const BLASTOISE: FormSpec = {
  name: "Blastoise",
  emitter: [9, 1],
  marks: [13, 14],
  layers: [
    {
      x: 0,
      y: 8,
      art: `
.hhhhhhhhhhh......
hhhhhhhhhhhhh.....
hhhhhhhhhhhhhh....
hhhhhHhhhhhhhh....
hhhhhhhhhhhhhh....
hhhhhhhhhhHhhh....
hhhhhhhhhhhhhh....
hhhHhhhhhhhhhh....
hhhhhhhhhhhhhh....
hhhhhhhhhhhhhh....
hhhhhhhhhhhhhh....
.hhhhhhhhhhhh.....
..hhhhhhhhhh......`,
    },
    {
      x: 3,
      y: 0,
      art: `
GGGGGG
GGGGGo
GGGGGG
.GG...
.GG...
.GG...
.GG...
.GG...`,
    },
    {
      x: 6,
      y: 0,
      art: `
.....vv.....vv....
.....vvvvvvvvv....
...vvvvvvvvvvvv...
..vvvvvvvvvvvvvvv.
.vvvvvvvvvvvvWEvvv
.vvvvvvvvvvvvEEvvv
vvvvvvvvvvvvvvvvvv
.vvvvvvvvvvvoooooo
..vvvvvvvvvvvvvvv.
...vvvqqqqqqvvv...
..vvvqqqqqqqqvvvv.
.vvvvqqqqqqqqqvvvv
.vvvvqqqqqqqqqqvvv
.vvvvqqqqqqqqqq.vv
..vvvqqqqqqqqqq...
...vvqqqqqqqqqv...
...vvvqqqqqqqvvv..
...vvvvvvvvvvvvv..
..vvvvvv...vvvvvv.
..vvvvv.....vvvvv.
..vvvv.......vvvv.`,
    },
  ],
};

const COLOUR_NAMES = [...SHARED_COLOURS, "light", "blue", "shell", "shellLo", "belly", "fur", "furLo", "cannon"] as const;

const fixed = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };

export const squirtle = defineKanto({
  id: "squirtle",
  name: "Squirtle",
  blurb: "Squirtle, then Wartortle, then Blastoise. Blows bubbles as it walks, and once a loop fires a Water Gun.",
  alt: "Animated pixel art of Blastoise walking back and forth blowing bubbles and firing a Water Gun from its cannon",
  effect: "water",
  stages: [SQUIRTLE, SQUIRTLE, WARTORTLE, BLASTOISE],
  colourNames: COLOUR_NAMES,
  key: { w: "light", v: "blue", h: "shell", H: "shellLo", q: "belly", i: "fur", x: "furLo", G: "cannon" },
  poster: 80,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed, energy: "#3a8fd8", mark: "#e8602a", light: "#78c0e8", blue: "#4898c8", shell: "#c89850", shellLo: "#8a6030", belly: "#f8f0d0", fur: "#e0f0ff", furLo: "#b8c0d0", cannon: "#7888a0" },
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed, energy: "#3a8fd8", mark: "#d86a9a", light: "#90d8e8", blue: "#7078c8", shell: "#e0a040", shellLo: "#a06820", belly: "#f8f0d0", fur: "#f0e8ff", furLo: "#c8b8d8", cannon: "#9098a8" },
    },
  ],
});
