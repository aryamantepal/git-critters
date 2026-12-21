// The Kanto critters share one engine: each is a line of hand-drawn forms, and the
// stage picks which form it has evolved into. They walk back and forth, blink, and
// once a loop stop to use a move that suits their type.
import { Canvas } from "../engine/canvas.ts";
import { colourIndexes, defineCritter } from "../engine/critter.ts";
import type { Colourway, Critter } from "../engine/critter.ts";
import type { Point } from "../engine/mask.ts";
import { round, TAU } from "../engine/motion.ts";
import { blinkFrames, perTraits } from "../engine/traits.ts";
import type { Mood, Traits } from "../engine/traits.ts";

export const WIDTH = 180;
export const HEIGHT = 120;
export const FRAMES = 200;
const MARGIN = 2;
/** The row the feet stand on. */
const GROUND = 110;

/** Colours every Kanto critter has. The rest are its own. */
export const SHARED_COLOURS = ["rim", "line", "eye", "white", "energy", "mark", "flash"] as const;

export type Effect = "electric" | "fire" | "grass" | "water";

export interface Layer {
  /** Where the art's top-left pixel goes, not counting the outline. */
  x: number;
  y: number;
  /** One character a pixel: "." is see-through, "o" the line, "E" eye, "W" glint, the rest from the key. */
  art: string;
}

export interface FormSpec {
  name: string;
  /** Drawn in order, each with its own outline, facing right. */
  layers: readonly Layer[];
  /** Where its move comes from, in the same coordinates as the layers: a mouth, cheek, bulb or cannon. */
  emitter: Point;
  /** Where its marks sit. */
  marks: Point;
  /** The tip of a burning tail, for the fire line. */
  flame?: Point;
}

export interface KantoSpec<Name extends string> {
  id: string;
  name: string;
  blurb: string;
  alt: string;
  effect: Effect;
  /** The form at each stage, 0 to 3. */
  stages: readonly [FormSpec, FormSpec, FormSpec, FormSpec];
  /** Every colour in palette order, starting with `SHARED_COLOURS`. */
  colourNames: readonly Name[];
  /** Which colour each art character is, besides o, E and W. */
  key: Readonly<Record<string, Name>>;
  colourways: readonly Colourway<Name>[];
  poster: number;
}

interface Sprite {
  width: number;
  height: number;
  /** Facing right, then facing left. Each has its eyes open, then shut. */
  pixels: readonly [readonly [Uint8Array, Uint8Array], readonly [Uint8Array, Uint8Array]];
  emitter: Point;
  marks: Point;
  flame?: Point;
}

function rowsOf(art: string): string[] {
  return art.replace(/^\n+|\n+$/g, "").split("\n");
}

/** Draw a form once, outlined and with its blink, in both directions. */
function buildSprite(form: FormSpec, keyIndex: Readonly<Record<string, number>>, line: number): Sprite {
  let width = 0;
  let height = 0;
  for (const layer of form.layers) {
    const rows = rowsOf(layer.art);
    width = Math.max(width, layer.x + Math.max(...rows.map((r) => r.length)) + 2);
    height = Math.max(height, layer.y + rows.length + 2);
  }
  const canvas = new Canvas(width, height);
  const eyes: number[] = [];
  for (const layer of form.layers) {
    const rows = rowsOf(layer.art);
    const shape = canvas.mask();
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && shape.addPixel(layer.x + x + 1, layer.y + y + 1)));
    canvas.fill(shape.grown(), line);
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        const colour = keyIndex[ch];
        if (colour === undefined) throw new Error(`${form.name} uses unknown colour "${ch}"`);
        const at = (layer.y + y + 1) * width + layer.x + x + 1;
        canvas.pixels[at] = colour;
        if (ch === "E" || ch === "W") eyes.push(at);
      }),
    );
  }

  // Shut: the eye takes the colour beside it, with a line along its bottom row.
  const shut = canvas.pixels.slice();
  const eyeSet = new Set(eyes);
  for (const at of eyes) {
    let left = at - 1;
    while (eyeSet.has(left)) left--;
    shut[at] = canvas.pixels[left];
    if (!eyeSet.has(at + width)) shut[at] = line;
  }

  const flip = (pixels: Uint8Array) => {
    const out = new Uint8Array(pixels.length);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) out[y * width + width - 1 - x] = pixels[y * width + x];
    return out;
  };
  const shift = ([x, y]: Point): Point => [x + 1, y + 1];
  return {
    width,
    height,
    pixels: [
      [canvas.pixels, shut],
      [flip(canvas.pixels), flip(shut)],
    ],
    emitter: shift(form.emitter),
    marks: shift(form.marks),
    flame: form.flame && shift(form.flame),
  };
}

interface Pose {
  /** The middle of the sprite, and its top. */
  x: number;
  top: number;
  facing: 1 | -1;
  blink: boolean;
  /** How far through its move it is, or -1 when it isn't using one. */
  move: number;
}

// Where each part of a lap starts, as a fraction of it: walk right, stop and use a
// move, walk back, then rest facing the other way.
const WALK_RIGHT = 0;
const STOP = 0.3;
const MOVE_FROM = 0.33;
const MOVE_TO = 0.47;
const WALK_LEFT = 0.5;
const REST = 0.8;
const STEPS = 6; // steps per walk
// The loop starts partway through a walk, so it never wraps round mid-turn.
const START = 0.1;

const LAPS: Readonly<Record<Mood, number>> = { resting: 1, steady: 1, lively: 2 };
const smoothstep = (t: number) => t * t * (3 - 2 * t);

function buildPoses(sprite: Sprite, mood: Mood): Pose[] {
  const laps = LAPS[mood];
  const reach = mood === "resting" ? 0 : Math.min(44, (WIDTH - sprite.width) / 2 - 16);
  const blinks = blinkFrames(mood, [24, 92, 158], FRAMES);
  return Array.from({ length: FRAMES }, (_, i): Pose => {
    const u = ((i * laps) / FRAMES + START) % 1;
    let along = -1;
    let facing: 1 | -1 = 1;
    let bob = 0;
    let move = -1;
    if (u < STOP) {
      const t = (u - WALK_RIGHT) / (STOP - WALK_RIGHT);
      along = -1 + 2 * smoothstep(t);
      bob = Math.abs(Math.sin(Math.PI * STEPS * t));
    } else if (u < WALK_LEFT) {
      along = 1;
      if (u >= MOVE_FROM && u < MOVE_TO) move = (u - MOVE_FROM) / (MOVE_TO - MOVE_FROM);
    } else if (u < REST) {
      const t = (u - WALK_LEFT) / (REST - WALK_LEFT);
      along = 1 - 2 * smoothstep(t);
      facing = -1;
      bob = Math.abs(Math.sin(Math.PI * STEPS * t));
    } else {
      facing = -1;
    }
    if (mood === "resting") facing = 1;
    return {
      x: WIDTH / 2 + along * reach,
      top: GROUND - sprite.height + 1 - round(1.6 * bob),
      facing,
      blink: blinks.has(i),
      move,
    };
  });
}

/** A point on the sprite, as it's placed and facing this frame. */
function place(sprite: Sprite, pose: Pose, [x, y]: Point): Point {
  const left = round(pose.x - sprite.width / 2);
  const px = pose.facing === 1 ? x : sprite.width - 1 - x;
  return [left + px, pose.top + y];
}

function dot(canvas: Canvas, x: number, y: number, colour: number): void {
  const px = round(x);
  const py = round(y);
  if (px >= MARGIN && px < WIDTH - MARGIN && py >= MARGIN && py < HEIGHT - MARGIN) canvas.pixels[py * WIDTH + px] = colour;
}

/** Something always moves: sparks, embers, leaves or bubbles, born every few frames. */
function drawAmbient(canvas: Canvas, effect: Effect, sprite: Sprite, pose: Pose, index: number, C: Colours): void {
  const [ex, ey] = place(sprite, pose, sprite.emitter);
  if (effect === "electric") {
    // Little sparks crackle at the cheek, somewhere new every frame.
    const spots: Point[] = [
      [-2, -2],
      [2, -1],
      [-1, 2],
      [2, 2],
      [0, -3],
    ];
    const [dx, dy] = spots[index % spots.length];
    dot(canvas, ex + dx * pose.facing, ey + dy, C.energy);
    dot(canvas, ex + (dx + Math.sign(dx || 1)) * pose.facing, ey + dy, C.energy);
    return;
  }
  if (effect === "fire") return; // the tail flame flickers every frame instead
  // Leaves drift up from the bulb, and bubbles from the mouth.
  const every = 5; // divides FRAMES, so the loop closes
  const life = 20;
  for (let age = index % every; age < life; age += every) {
    const n = Math.floor(((index - age + FRAMES) % FRAMES) / every);
    const sway = Math.sin(age / 3 + n) * (effect === "grass" ? 2 : 1);
    const side = ((n * 7) % 5) - 2;
    const x = ex + side + sway;
    const y = ey - 2 - age;
    dot(canvas, x, y, C.energy);
    if (effect === "grass" && age < 12) dot(canvas, x + 1, y, C.energy);
  }
}

function drawFlame(canvas: Canvas, sprite: Sprite, pose: Pose, index: number, big: number, C: Colours): void {
  if (!sprite.flame) return;
  const [fx, fy] = place(sprite, pose, sprite.flame);
  // Four shapes in turn, so it flickers every frame.
  const flicker = [0, 1, 0.4, 1.4][index % 4];
  const lean = [0, 1, -1, 0][index % 4] * pose.facing;
  const r = 2 + big;
  const outer = canvas.mask().addDisc(fx, fy - r, r);
  outer.addPolygon([
    [fx - r + 1, fy - r],
    [fx + r, fy - r],
    [fx + lean + 0.5, fy - 2 * r - 2 - flicker - big],
  ]);
  canvas.sticker(outer, C.flame, C.line);
  canvas.fill(canvas.mask().addDisc(fx, fy - r + 1, Math.max(1, r - 1.4)), C.flameHi);
}

/** The move it stops to use once a lap. */
function drawMove(canvas: Canvas, effect: Effect, sprite: Sprite, pose: Pose, C: Colours): void {
  if (pose.move < 0) return;
  const t = pose.move;
  const [ex, ey] = place(sprite, pose, sprite.emitter);
  const f = pose.facing;
  if (effect === "electric") {
    // A thunderbolt comes down onto its head, flickering between two zigzags.
    const zig = Math.floor(t * 20) % 2 === 0 ? 1 : -1;
    const bolt = canvas.mask();
    const bottom = pose.top - 2;
    const points: Point[] = [];
    for (let y = MARGIN + 1, n = 0; y < bottom; y += 9, n++) points.push([pose.x + (n % 2 === 0 ? 5 : -5) * zig, y]);
    points.push([pose.x, bottom]);
    bolt.addLine(points);
    canvas.fill(bolt.grown(), C.energy);
    canvas.fill(bolt, C.flash);
    return;
  }
  // A stream: each shot leaves the emitter and flies forward.
  const span = 22;
  const shots = round(t * span);
  for (let s = Math.max(0, shots - 10); s <= shots; s++) {
    const age = shots - s;
    const x = ex + f * (2 + age * 2.4);
    if (effect === "fire") {
      const y = ey + Math.sin(s * 1.7) * 1.5 - age * 0.3;
      dot(canvas, x, y, C.energy);
      dot(canvas, x + f, y, C.energy);
      if (age < 6) dot(canvas, x, y - 1, C.energy);
    } else if (effect === "water") {
      const y = ey + age * age * 0.04;
      dot(canvas, x, y, C.energy);
      dot(canvas, x + f, y, C.energy);
      if (age % 3 === 0) dot(canvas, x, y - 1, C.energy);
    } else {
      const y = ey - 2 + Math.sin(s * 2.3) * 3 - age * 0.6;
      dot(canvas, x, y, C.energy);
      dot(canvas, x + 1, y, C.energy);
      dot(canvas, x, y + 1, C.energy);
    }
  }
}

function drawMarks(canvas: Canvas, sprite: Sprite, pose: Pose, marks: number, C: Colours): void {
  for (let n = 0; n < marks; n++) {
    const [x, y] = place(sprite, pose, [sprite.marks[0] + (n - (marks - 1) / 2) * 3, sprite.marks[1]]);
    dot(canvas, x, y, C.mark);
    dot(canvas, x, y + 1, C.mark);
  }
}

type Colours = Readonly<Record<string, number>>;

function stampSprite(canvas: Canvas, sprite: Sprite, pose: Pose, pixels: Uint8Array): void {
  const left = round(pose.x - sprite.width / 2);
  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const colour = pixels[y * sprite.width + x];
      if (colour) canvas.pixels[(pose.top + y) * WIDTH + left + x] = colour;
    }
  }
}

export interface KantoCritter extends Critter {
  /** The frames of evolving from one stage's form into the next's, for docs and previews. */
  evolution(from: Traits["stage"], to: Traits["stage"]): Critter;
  formAt(stage: Traits["stage"]): string;
}

export function defineKanto<Name extends string>(spec: KantoSpec<Name>): KantoCritter {
  const C = colourIndexes(spec.colourNames) as Colours;
  const keyIndex: Record<string, number> = { o: C.line, E: C.eye, W: C.white };
  for (const [ch, name] of Object.entries(spec.key)) keyIndex[ch] = C[name as string];
  const sprites = spec.stages.map((form) => buildSprite(form, keyIndex, C.line));
  const hasFlame = spec.effect === "fire";

  const prepare = perTraits((traits: Traits) => buildPoses(sprites[traits.stage], traits.mood));

  function draw(index: number, traits: Traits): Uint8Array {
    const sprite = sprites[traits.stage];
    const pose = prepare(traits)[index];
    const canvas = new Canvas(WIDTH, HEIGHT);
    stampSprite(canvas, sprite, pose, sprite.pixels[pose.facing === 1 ? 0 : 1][pose.blink ? 1 : 0]);
    drawMarks(canvas, sprite, pose, traits.marks, C);
    if (hasFlame) drawFlame(canvas, sprite, pose, index, traits.stage === 3 ? 1 : 0, C);
    drawAmbient(canvas, spec.effect, sprite, pose, index, C);
    drawMove(canvas, spec.effect, sprite, pose, C);
    canvas.strengthenEdges([[C.line, C.rim]]);
    return canvas.pixels;
  }

  const critter = defineCritter({
    id: spec.id,
    name: spec.name,
    blurb: spec.blurb,
    alt: spec.alt,
    width: WIDTH,
    height: HEIGHT,
    frames: FRAMES,
    delayMs: 60,
    poster: spec.poster,
    colourNames: spec.colourNames,
    bodyColour: "energy" as Name,
    accentColours: ["mark" as Name],
    fixedColours: spec.colourNames.filter((name) => name !== "energy" && name !== "mark"),
    edgeColours: ["rim", "energy", "mark"] as Name[],
    colourways: spec.colourways,
    draw,
  });

  return {
    ...critter,
    formAt: (stage) => spec.stages[stage].name,
    evolution: (from, to) => defineEvolution(spec, sprites, from, to, C),
  };
}

const EVOLVE_FRAMES = 120;
const FLASH_FROM = 16;
const GLOW_FROM = 84;
const REVEAL = 96;

/** Which form shows while it flashes: swapping back and forth faster and faster. */
function showsNext(index: number): boolean {
  if (index < FLASH_FROM) return false;
  if (index >= GLOW_FROM) return true;
  const t = (index - FLASH_FROM) / (GLOW_FROM - FLASH_FROM);
  // The swaps speed up: the phase grows with the square of time.
  return Math.floor(2 + 26 * t * t) % 2 === 1;
}

function defineEvolution<Name extends string>(
  spec: KantoSpec<Name>,
  sprites: readonly Sprite[],
  from: Traits["stage"],
  to: Traits["stage"],
  C: Colours,
): Critter {
  const pose = (sprite: Sprite): Pose => ({ x: WIDTH / 2, top: GROUND - sprite.height + 1, facing: 1, blink: false, move: -1 });
  return defineCritter({
    id: `${spec.id}-evolution`,
    name: `${spec.stages[from].name} evolving into ${spec.stages[to].name}`,
    blurb: `${spec.stages[from].name} glows, flashes, and evolves into ${spec.stages[to].name}.`,
    alt: `Animated pixel art of ${spec.stages[from].name} glowing white and evolving into ${spec.stages[to].name}`,
    width: WIDTH,
    height: HEIGHT,
    frames: EVOLVE_FRAMES,
    delayMs: 60,
    poster: REVEAL + 4,
    colourNames: spec.colourNames,
    bodyColour: "energy" as Name,
    accentColours: ["mark" as Name],
    fixedColours: [],
    edgeColours: ["rim", "energy"] as Name[],
    colourways: spec.colourways,
    draw(index) {
      const canvas = new Canvas(WIDTH, HEIGHT);
      const sprite = sprites[showsNext(index) ? to : from];
      const p = pose(sprite);
      const pixels = sprite.pixels[0][0];
      const glowing = index >= FLASH_FROM && index < REVEAL;
      stampSprite(canvas, sprite, p, glowing ? pixels.map((c) => (c === 0 || c === C.line ? c : C.flash)) : pixels);
      if (!glowing && index >= REVEAL && spec.effect === "fire") drawFlame(canvas, sprite, p, index, to === 3 ? 1 : 0, C);
      // Sparkles circle it while it changes, and burst out once it has.
      const count = 8;
      for (let n = 0; n < count; n++) {
        const turn = (TAU * n) / count + (TAU * index) / 40;
        const burst = index >= REVEAL ? (index - REVEAL) * 1.6 : 0;
        const r = 30 + 4 * Math.sin((TAU * index) / 20 + n) + burst;
        if (index < FLASH_FROM - 6 || r > 70) continue;
        const x = WIDTH / 2 + Math.cos(turn) * r;
        const y = GROUND - sprite.height / 2 + Math.sin(turn) * r * 0.6;
        dot(canvas, x, y, C.energy);
        if ((index + n) % 2 === 0) {
          dot(canvas, x + 1, y, C.energy);
          dot(canvas, x - 1, y, C.energy);
          dot(canvas, x, y + 1, C.energy);
          dot(canvas, x, y - 1, C.energy);
        }
      }
      canvas.strengthenEdges([[C.line, C.rim]]);
      return canvas.pixels;
    },
  });
}
