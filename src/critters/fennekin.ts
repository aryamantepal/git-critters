import { defineKanto, SHARED_COLOURS } from "./kanto.ts";
import type { FormSpec } from "./kanto.ts";

const FENNEKIN: FormSpec = {
  name: "Fennekin",
  emitter: [27, 13],
  embers: [14, 3],
  marks: [13, 20],
  layers: [
    {
      x: 0,
      y: 9,
      art: `
..rr.......
.rrrr......
rrrrrr.....
rrryyyy....
.yyyyyyy...
.yyyyyyyy..
..yyyyyyyy.
...yyyyyyyy
.....yyyyyy`,
    },
    {
      x: 7,
      y: 15,
      art: `
.yyyyyyyyyy....
yyyyyyyyyyyyy..
yyyyyyyyyyyyyy.
yyyyyyyyyyyyyy.
yyyyyyyyyyyyy..
yyyy.....yyyy..
.yyy.....yyyy..
.ddd......ddd..
.ddd......ddd..`,
    },
    {
      x: 8,
      y: 0,
      art: `
..rr..........rr...
.rrry........yrrr..
.rrryy......yyrrr..
.yrrryy....yyrrry..
.yyrrryy..yyrrryy..
..yyrryyyyyyrryy...
..yyyyyyyyyyyyyy...
..yyyyyyyyyyyyyyy..
.yyyyyyyyyyyyyyyy..
wyyyyWryyyyyyWryyw.
wwyyyErryyyyyErryww
wwwyyEryyyyyyEryyww
.wwwwyyyywwwyyyww..
..wwwwwwwwddwwww...
...wwwwwwwwwwww....
.....wwwwwwww......`,
    },
  ],
};

const BRAIXEN: FormSpec = {
  name: "Braixen",
  emitter: [32, 8],
  marks: [14, 19],
  flame: [29, 11],
  layers: [
    {
      x: 0,
      y: 13,
      art: `
..rrr.....
.rrrrr....
rrrrrrr...
rrryyyyy..
.yyyyyyy..
.yyyyyyyy.
..yyyyyyyy
...yyyyyyy
....yyyyyy`,
    },
    {
      x: 28,
      y: 11,
      art: `
kk
kk
kk
kk
kk
kk
kk`,
    },
    {
      x: 9,
      y: 15,
      art: `
..wwwwwwww.........
..yyyyyyyyyy.......
..yyyyyyyyyyyyyyww.
..yyyyyyy..yyyyyww.
..yyyyyyyy.........
.wwwwwwwwww........
wwwwwwwwwwww.......
wwwwwwwwwwwww......
.wwwwwwwwwww.......
..dddddddddd.......
..dddd..dddd.......
..dddd..dddd.......
..ddd....ddd.......
..ddd....ddd.......
..rrrr...rrrr......`,
    },
    {
      x: 5,
      y: 0,
      art: `
..rr.........rr...
.rrrr.......rrrr..
.rrrry.....yrrrr..
.yrrryy...yyrrry..
..yrrryy.yyrrry...
..yyrryyyyyrryy...
...yyyyyyyyyyyy...
..yyyyyyyyyyyyyy..
.wyyyyWryyyyyWryy.
wwyyyyErryyyyErryy
wwwyyyEryyyyyEryyw
.wwwwyyyywwwyyyww.
..wwwwwwwwwddwww..
....wwwwwwwwww....`,
    },
  ],
};

const DELPHOX: FormSpec = {
  name: "Delphox",
  emitter: [27, 13],
  marks: [17, 24],
  flame: [29, 11],
  layers: [
    {
      x: 28,
      y: 11,
      art: `
kk
kk
kk
kk
kk
kk
kk
kk
kk
kk`,
    },
    {
      x: 4,
      y: 16,
      art: `
......rrrrrrrrrr...........
.....rrrrrrrrrrrr..........
....rrrwwwwwwwrrrrr........
....rrrwwwwwwwrrrrrrrrrddd.
...rrrrwwwwwwwrrrrrrrrrddd.
...rrrrrwwwwwrrr.RRRRRR....
...rrrrrwwwwwrrr...RRR.....
...rrrrrwwwwwrrr...........
...rrrrrrwwwrrrr...........
..yyyyyyrrrryyyyy..........
..yyyyyyyrryyyyyyy.........
.rrryyyyyrryyyyrrr.........
.rrrrryyyrryyyrrrrr........
.rrrrrrrrrrrrrrrrrr........
rrrrRrrrrrrrrrrRrrrr.......
rrrrRrrrrrrrrrrRrrrr.......
rrrrRrrrrRrrrrrRrrrrr......
yyyyyyyyyyyyyyyyyyyyy......
.yyyyyyyyyyyyyyyyyyy.......
...ddddd....ddddd..........`,
    },
    {
      x: 3,
      y: 0,
      art: `
....rr............rr......
...rrrr..........rrrr.....
...yrrry........yrrry.....
...yyrryy......yyrryy.....
....yyrryyyyyyyyrryy......
....yyyyyyyyyyyyyyyy......
...yyyyyyyyyyyyyyyyyy.....
...yyyyyyyyyyyyyyyyyyy....
rrwyyyyyWryyyyyyWryyywrr..
rrrwyyyyErryyyyyErryywrrr.
rrrrwyyyEryyyyyyEryywrrrr.
rrrrwwyyyyyywwwyyyywwrrrr.
.rrrrwwwwwwwwwddwwww.rrr..
.rrrr.wwwwwwwwwwwww..rrr..
..rrrr..wwwwwwwww...rrr...
...rrr..............rr....
....rr....................`,
    },
  ],
};

const COLOUR_NAMES = [...SHARED_COLOURS, "coat", "red", "redLo", "fluff", "dark", "stick", "flame", "flameHi"] as const;

const fixed = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };

export const fennekin = defineKanto({
  id: "fennekin",
  name: "Fennekin",
  blurb: "Fennekin, then Braixen, then Delphox. Embers rise from its ears until it carries a burning stick, and once a loop it uses Ember or Mystical Fire.",
  alt: "Animated pixel art of Delphox walking back and forth with a burning wand, casting a swirl of Mystical Fire",
  effect: "fire",
  moves: ["stream", "stream", "stream", "mystical"],
  stages: [FENNEKIN, FENNEKIN, BRAIXEN, DELPHOX],
  colourNames: COLOUR_NAMES,
  key: { y: "coat", r: "red", R: "redLo", w: "fluff", d: "dark", k: "stick" },
  poster: 78,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed, energy: "#e8602a", mark: "#3a8fd8", coat: "#f8d058", red: "#d85038", redLo: "#a03428", fluff: "#fff8e8", dark: "#4a4048", stick: "#8a5c38", flame: "#f8a030", flameHi: "#ffe880" },
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed, energy: "#e8602a", mark: "#3a8fd8", coat: "#e8dcc8", red: "#9868b8", redLo: "#704890", fluff: "#fffaf4", dark: "#504858", stick: "#7a5c50", flame: "#f8a030", flameHi: "#ffe880" },
    },
  ],
});
