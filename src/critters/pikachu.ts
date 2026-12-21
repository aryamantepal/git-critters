import { defineKanto, SHARED_COLOURS } from "./kanto.ts";
import type { FormSpec } from "./kanto.ts";

const PIKACHU: FormSpec = {
  name: "Pikachu",
  emitter: [9, 16],
  marks: [17, 14],
  layers: [
    {
      x: 0,
      y: 6,
      art: `
yyyyy.....
.yyyyy....
..yyy.....
.yyy......
yyyyyy....
..yyyyy...
....yyy...
...yyy....
..nnnnn...
...nnn....`,
    },
    {
      x: 8,
      y: 0,
      art: `
k................k
kk..............kk
kkk............kkk
.kky..........ykk.
..yyy........yyy..
..yyyyyyyyyyyyyy..
.yyyyyyyyyyyyyyyy.
.yyWEyyyyyyyyWEyy.
.yyEEyyyyyyyyEEyy.
.rryyyyyyoyyyyrry.
.rryyyyoyoyoyyrry.
..yyyyyyyyyyyyyy..
...yyyyyyyyyyyy...
....yyyyyyyyyy....
...yyoyyyyyyoyy...
...yyoyyyyyyoyy...
...yyyyyyyyyyyy...
....yyyyyyyyyy....
...yyy......yyy...`,
    },
  ],
};

const RAICHU: FormSpec = {
  name: "Raichu",
  emitter: [9, 13],
  marks: [19, 18],
  layers: [
    {
      x: 0,
      y: 2,
      art: `
.......nnn
......nnn.
.....nnn..
....nn....
...nn.....
..nn......
..nn......
...nn.....
....nn....
.....nn...
......nn..
.......nn.
........nn
........nn
.......nnn`,
    },
    {
      x: 8,
      y: 0,
      art: `
nn..................nn
nnn................nnn
nnnn..............nnnn
nnyaa............aaynn
.nyyaa..........aayyn.
..aaaaa........aaaaa..
...aaaaaaaaaaaaaaaa...
..aaaaaaaaaaaaaaaaaa..
.aaaaaaaaaaaaaaaaaaaa.
.aaaWEaaaaaaaaaaWEaaa.
.aaaEEaaaaaaaaaaEEaaa.
.aaaaaaaaaoaaaaaaaaaa.
yyyaaaaaoaoaoaaaaaayyy
yyyaaaaaaaaaaaaaaaayyy
.aaaaaaaaaaaaaaaaaaaa.
..aaaaaaaaaaaaaaaaaa..
...aaaacccccccccaaa...
..aaoacccccccccccaoaa.
..aaoacccccccccccaoaa.
..aaaacccccccccccaaaa.
...aaaacccccccccaaaa..
....aaaaaaaaaaaaaaa...
...nnnnaa.....aannnn..
...nnnnn.......nnnnn..`,
    },
  ],
};

const COLOUR_NAMES = [...SHARED_COLOURS, "yellow", "tip", "cheek", "brown", "orange", "cream"] as const;

const fixed = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff", tip: "#2a2230" };

export const pikachu = defineKanto({
  id: "pikachu",
  name: "Pikachu",
  blurb: "Pikachu, then Raichu. Walks about with sparking cheeks and calls down a Thunderbolt once a loop.",
  alt: "Animated pixel art of Pikachu walking back and forth with sparking cheeks and calling down a Thunderbolt",
  effect: "electric",
  stages: [PIKACHU, PIKACHU, PIKACHU, RAICHU],
  colourNames: COLOUR_NAMES,
  key: { y: "yellow", k: "tip", r: "cheek", n: "brown", a: "orange", c: "cream" },
  poster: 80,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed, energy: "#d89a00", mark: "#b8508a", yellow: "#f8d030", cheek: "#e83838", brown: "#8a5a28", orange: "#f08830", cream: "#f8e0a0" },
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed, energy: "#d89a00", mark: "#3a8fd8", yellow: "#f8b830", cheek: "#e83838", brown: "#6a4020", orange: "#e8a040", cream: "#f8e8b8" },
    },
  ],
});
