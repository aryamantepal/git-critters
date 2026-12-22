import { defineKanto, SHARED_COLOURS } from "./kanto.ts";
import type { FormSpec } from "./kanto.ts";

const CHESPIN: FormSpec = {
  name: "Chespin",
  emitter: [10, 1],
  vines: [14, 4],
  marks: [12, 19],
  layers: [
    {
      x: 0,
      y: 17,
      art: `
gg.....
.ggg...
.gggggg
..ggggg
...ggg.`,
    },
    {
      x: 5,
      y: 14,
      art: `
..bbbbbbbbbb..
.bbbbbbbbbbbb.
bbbmmmmmmmbbbb
bbmmmmmmmmmbbb
bbmmmmmmmmm.mm
.bmmmmmmmmm...
.bbbmmmmmbb...
.bbbb..bbbb...
.mmmm..mmmmm..`,
    },
    {
      x: 2,
      y: 0,
      art: `
..g....g....g.....
..gg...gg...gg..g.
..ggg..ggg..ggggg.
..ggggggggggggggg.
.ggGggggGggggGgggg
.gggggggggggggggg.
ggggggmmmggggmmmg.
gggggmmmmmmmmmmmmm
ggggmmmmWEmmmmWEmm
ggggmmmmEEmmmmEEmm
.gggmmmmEEmnnmEEm.
.gggmmmmmmmnmmmmm.
..ggmmmmmmwwwmmm..
....mmmmmmmmmmm...`,
    },
  ],
};

const QUILLADIN: FormSpec = {
  name: "Quilladin",
  emitter: [10, 2],
  vines: [18, 4],
  marks: [16, 24],
  layers: [
    {
      x: 1,
      y: 8,
      art: `
......gggggggggggggg....
....gggggggggggggggggg..
...ggggggggggggggggggggg
gggggGgggggggggggggGgggg
.ggggggggggggggggggggggg
..gggggggggggggggggggggg
ggggGgggggggggggggggGggg
.ggggggggggggggggggggggg
..gggggggggggggggggggggg
gggggGgggggggggggggGgggg
.ggggggggggggggggggggggg
...ggggggggggggggggggggg
....ggggggggggggggggggg.
......ggggggggggggggg...
......bbbbb....bbbbb....
.....mmmmmm....mmmmmm...`,
    },
    {
      x: 20,
      y: 17,
      art: `
bbb..
bbbbb
.bbbb
..mmm
..mm.`,
    },
    {
      x: 6,
      y: 0,
      art: `
.gg...........gg..
.ggg....g....ggg..
..ggg..ggg..ggg...
..ggggggggggggg...
.ggGgggggggggGggg.
.gggggmmmmmmmgggg.
ggggmmmmmmmmmmmmg.
gggmmmmmmmmmmmmmmm
gggmmmWEmmmmmmWEmm
gggmmmEEmmnnnmEEmm
.ggmmmEEmmmnmmEEm.
..gmmmmmmmmmmmmmm.
...mmmmmmwwwwmmm..
.....mmmmmmmmm....`,
    },
  ],
};

const CHESNAUGHT: FormSpec = {
  name: "Chesnaught",
  emitter: [10, 3],
  vines: [26, 4],
  marks: [20, 19],
  layers: [
    {
      x: 0,
      y: 3,
      art: `
......r...................
.....rrr.....r............
.....rrrr...rrr...........
....gggggggggrrr..........
...gggggggggggggg.........
r.gggggggggggggggg........
rrrgggggGggggggggggg......
rrrrggggggggggggggggg.....
.rrggggggggggGggggggg.....
..ggggggggggggggggggg.....
r.gggGggggggggggggggg.....
rrrggggggggggggggggggg....
rrrrgggggggGggggggggg.....
.rrgggggggggggggggggg.....
..ggggGgggggggggggggg.....
r.ggggggggggggggggggg.....
rrrggggggggggggggggg......
rrrrgggggGgggggggggg......
..ggggggggggggggggg.......
...ggggggggggggggg........
....gggggggggggggg........`,
    },
    {
      x: 8,
      y: 13,
      art: `
....wwwwwwwwwwwwww......
...wwwwwwwwwwwwwwwww....
..wwwwwwwwwwwwwwwwwww...
..wwwwwwwwwwwwwwwwwww...
.bbwwwwwwwwwwwwwwwwww...
.bbwwwwwwwwwwwwwwwwbb...
.bbbwwwwwwwwwwwwwwbbb...
.bbbbwwwwwwwwwwwwbbbb...
.bbbbbwwwwwwwwwwbbbbb...
.bbbbbbbwwwwwwbbbbbbb...
.bbbbbbbbb..bbbbbbbbb...
.gggggggg....gggggggg...
.ggGggggg....ggGggggg...
.gggggggg....gggggggg...
.mmmmmmmm....mmmmmmmmm..`,
    },
    {
      x: 27,
      y: 14,
      art: `
bbbb.....
bbbbbb...
.bbbbbb..
..gggggg.
.ggggGggr
.ggGggggg
.gggggGgr
..gggggg.
..mmmmm..
...mmm...`,
    },
    {
      x: 13,
      y: 0,
      art: `
...gg........gg...
...ggg......ggg...
...gggbbbbbbggg...
...bbbbbbbbbbbbb..
..bbbbbbbbbbbbbbb.
.wbbbbWEbbbbbWEbb.
.wwbbbEEbbbbbEEbbb
wwwbbbbbmmmmmmmbbb
wwwwbbmmmmnnmmmmm.
wwwwwmmmmmmmmmmmm.
.wwwwwmmoooooomm..
.wwwwwwwmmmmmmww..
..wwwwwwwwwwwwww..
....wwwwwwwwww....`,
    },
  ],
};

const COLOUR_NAMES = [...SHARED_COLOURS, "shell", "shellLo", "face", "fur", "mane", "spike", "nose"] as const;

const fixed = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };

export const chespin = defineKanto({
  id: "chespin",
  name: "Chespin",
  blurb: "Chespin, then Quilladin, then Chesnaught. Leaves drift off its quills, and once a loop it fires a Pin Missile or raises a Spiky Shield.",
  alt: "Animated pixel art of Chesnaught walking back and forth, raising a Spiky Shield and lashing out with a Vine Whip",
  effect: "grass",
  moves: ["pins", "pins", "pins", "shield"],
  stages: [CHESPIN, CHESPIN, QUILLADIN, CHESNAUGHT],
  colourNames: COLOUR_NAMES,
  key: { g: "shell", G: "shellLo", m: "face", b: "fur", w: "mane", r: "spike", n: "nose" },
  poster: 78,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed, energy: "#3f9a3a", mark: "#e8602a", shell: "#80b850", shellLo: "#588838", face: "#e8c890", fur: "#a87048", mane: "#f8f4e8", spike: "#d85040", nose: "#d85040" },
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed, energy: "#3f9a3a", mark: "#d86a9a", shell: "#d89850", shellLo: "#a06830", face: "#f0d8a8", fur: "#985840", mane: "#f8f0e0", spike: "#589848", nose: "#c84848" },
    },
  ],
});
