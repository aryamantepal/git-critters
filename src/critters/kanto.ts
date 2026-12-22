// The starters, most of them from Kanto, share one engine: each is a line of hand-drawn forms, and the
// stage picks which form it has evolved into. They walk back and forth, blink, and
// once a loop stop to use a move that suits their type.
import { Canvas } from "../engine/canvas.ts";
import { colourIndexes, defineCritter } from "../engine/critter.ts";
import type { Colourway, Critter } from "../engine/critter.ts";
import type { Mask, Point } from "../engine/mask.ts";
import { clamp, round, TAU } from "../engine/motion.ts";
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

/** The move it stops to use once a lap. A stream suits its effect: a Water Gun, Ember or Razor Leaf. */
export type Move = "stream" | "pins" | "shield" | "mystical";

export interface Layer {
  /** Where the art's top-left pixel goes, not counting the outline. */
  x: number;
  y: number;
  /** One character a pixel: "." is see-through, "o" the line, "E" eye, "W" glint, the rest from the key. */
  art: string;
}

/** One drawing of a form. */
export interface PoseSpec {
  /** Drawn in order, each with its own outline, facing right. */
  layers: readonly Layer[];
  /** Where its move comes from, in the same coordinates as the layers: a mouth, cheek, bulb or cannon. */
  emitter: Point;
  /** Where its marks sit. */
  marks: Point;
  /** What burns on a fire line: the tip of its tail or its stick. */
  flame?: Point;
  /** Where embers rise from, on a fire line's form with nothing burning. */
  embers?: Point;
  /** Where Vine Whip comes out, if it isn't just below the emitter. */
  vines?: Point;
}

export interface FormSpec extends PoseSpec {
  name: string;
  /** How it looks in the air, for a line that hops. */
  leap?: PoseSpec;
}

export interface KantoSpec<Name extends string> {
  id: string;
  name: string;
  blurb: string;
  alt: string;
  effect: Effect;
  /** How it gets about. It walks unless this says it hops. */
  gait?: "hop";
  /** Its move at each stage, if any isn't a stream. */
  moves?: readonly [Move, Move, Move, Move];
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
  embers?: Point;
  vines?: Point;
}

function rowsOf(art: string): string[] {
  return art.replace(/^\n+|\n+$/g, "").split("\n");
}

/** Draw a form once, outlined and with its blink, in both directions. */
function buildSprite(form: PoseSpec, keyIndex: Readonly<Record<string, number>>, line: number): Sprite {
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
        if (colour === undefined) throw new Error(`art uses unknown colour "${ch}"`);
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
    embers: form.embers && shift(form.embers),
    vines: form.vines && shift(form.vines),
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
  /** How far through the move it uses while it rests, or -1. */
  rest: number;
  /** Whether it's off the ground, for a line that hops. */
  air?: boolean;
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
// While it rests, an electric critter charges up an Electro Ball and throws it.
const CHARGE_FROM = 0.83;
const THROW = 0.88;
const BALL_LIFE = 84; // frames from the throw until it has faded away
const BALL_FADE = 24; // the last frames, as it fizzles out
const BALL_RADIUS = 5;
// The move it uses while it rests, for every line but the electric one.
const REST_MOVE_FROM = 0.82;
const REST_MOVE_TO = 0.98;
// The loop starts partway through a walk, so it never wraps round mid-turn.
const START = 0.1;

const LAPS: Readonly<Record<Mood, number>> = { resting: 1, steady: 1, lively: 2 };
const smoothstep = (t: number) => t * t * (3 - 2 * t);

function buildPoses(sprite: Sprite, mood: Mood, restMove: boolean): Pose[] {
  const laps = LAPS[mood];
  const reach = mood === "resting" ? 0 : Math.min(44, (WIDTH - sprite.width) / 2 - 16);
  const blinks = blinkFrames(mood, [24, 92, 158], FRAMES);
  return Array.from({ length: FRAMES }, (_, i): Pose => {
    const u = ((i * laps) / FRAMES + START) % 1;
    let along = -1;
    let facing: 1 | -1 = 1;
    let bob = 0;
    let move = -1;
    let rest = -1;
    let lunge = 0;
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
      if (restMove) {
        // It turns round to face the open side of the frame for its move.
        facing = 1;
        if (u >= REST_MOVE_FROM && u < REST_MOVE_TO) {
          rest = (u - REST_MOVE_FROM) / (REST_MOVE_TO - REST_MOVE_FROM);
          lunge = rest < 0.5 ? 3 * Math.sin(Math.PI * Math.min(1, rest / 0.3)) : 0;
        }
      }
    }
    if (mood === "resting") facing = 1;
    return {
      x: WIDTH / 2 + along * reach + facing * round(lunge),
      top: GROUND - sprite.height + 1 - round(1.6 * bob),
      facing,
      blink: blinks.has(i),
      move,
      rest,
    };
  });
}

// A hopping line covers each side of its lap in a few hops, crouching between them. In
// place of a stop for its move, it turns round, leaps, and throws at the top.
const HOPS = 3;
const CROUCH = 0.3; // the part of each hop spent on the ground
const LEAP_FROM = 0.32;
const LEAP_TO = 0.5;
const LEAP_AIR = 0.62; // it lands this far through, and the throw flies on
const THROW_AT = 0.24;

function buildHops(sprite: Sprite, mood: Mood): Pose[] {
  const laps = LAPS[mood];
  const reach = mood === "resting" ? 0 : Math.min(46, (WIDTH - sprite.width) / 2 - 10);
  const hopHeight = 10 + sprite.height * 0.35;
  const leapHeight = mood === "resting" ? 14 : 30 + sprite.height * 0.5;
  const blinks = blinkFrames(mood, [24, 92, 158], FRAMES);
  const arc = (t: number) => 4 * t * (1 - t);
  /** How far along its hops it is, from 0 to 1, and how high. It only moves forward in the air. */
  const hop = (t: number): [number, number] => {
    const n = Math.min(HOPS - 1, Math.floor(t * HOPS));
    const air = clamp((t * HOPS - n - CROUCH) / (1 - CROUCH), 0, 1);
    return [(n + air) / HOPS, mood === "resting" ? 0 : hopHeight * arc(air)];
  };
  return Array.from({ length: FRAMES }, (_, i): Pose => {
    const u = ((i * laps) / FRAMES + START) % 1;
    let along = -1;
    let facing: 1 | -1 = 1;
    let height = 0;
    let move = -1;
    let rest = -1;
    if (u < STOP) {
      const [far, high] = hop(u / STOP);
      along = -1 + 2 * far;
      height = high;
    } else if (u < WALK_LEFT) {
      along = 1;
      facing = -1;
      if (u >= LEAP_FROM) {
        move = (u - LEAP_FROM) / (LEAP_TO - LEAP_FROM);
        if (move < LEAP_AIR) height = leapHeight * arc(move / LEAP_AIR);
      }
    } else if (u < REST) {
      const [far, high] = hop((u - WALK_LEFT) / (REST - WALK_LEFT));
      along = 1 - 2 * far;
      facing = -1;
      height = high;
    } else if (u >= REST_MOVE_FROM && u < REST_MOVE_TO) {
      rest = (u - REST_MOVE_FROM) / (REST_MOVE_TO - REST_MOVE_FROM);
    }
    if (mood === "resting") facing = 1;
    return {
      x: WIDTH / 2 + along * reach,
      top: GROUND - sprite.height + 1 - round(height),
      facing,
      blink: blinks.has(i),
      move,
      rest,
      air: height > 2,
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
  const [ex, ey] = place(sprite, pose, sprite.embers ?? sprite.emitter);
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
  if (effect === "fire" && !sprite.embers) return; // its flame flickers every frame instead
  // Leaves drift up from the bulb or quills, bubbles from the mouth, and embers from the ears.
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

/** A shape without its outermost pixels, for a bright core whose edge must not touch the page. */
function inside(mask: Mask): Mask {
  return mask.minus(mask.grown().minus(mask).grown());
}

/** Pin Missile: a volley of needles that arc over and stick in the ground. */
function drawPins(canvas: Canvas, sprite: Sprite, pose: Pose, C: Colours): void {
  const [ex, ey] = place(sprite, pose, sprite.emitter);
  const f = pose.facing;
  for (let n = 0; n < 5; n++) {
    const age = (pose.move - n * 0.09) / 0.6;
    if (age <= 0) continue;
    const t = Math.min(1, age);
    const far = 20 + n * 7 + sprite.width * 0.4;
    const at = (s: number): Point => [ex + f * far * s, ey + (GROUND - 3 - ey) * s - 44 * s * (1 - s)];
    const [x, y] = at(t);
    const [bx, by] = at(Math.max(0, t - 0.05));
    const long = Math.hypot(x - bx, y - by) || 1;
    const pin = canvas.mask().addLine([[x - ((x - bx) / long) * 5, y - ((y - by) / long) * 5], [x, y]]);
    glowLine(canvas, clip(pin), C);
  }
}

/** Spiky Shield: a hexagon of light opens in front of it, ringed with spikes, and shrinks away. */
function drawShield(canvas: Canvas, sprite: Sprite, pose: Pose, C: Colours): void {
  const t = pose.move;
  const open = Math.min(1, t / 0.25, (1 - t) / 0.2);
  if (open <= 0) return;
  const x = pose.x + pose.facing * (sprite.width / 2 + 2);
  const y = pose.top + sprite.height * 0.52;
  const r = 15 * open;
  const ring = (inner: number, outer: number, points: number): Point[] =>
    Array.from({ length: points * 2 }, (_, n): Point => {
      const reach = n % 2 === 0 ? outer : inner;
      const angle = (Math.PI * n) / points;
      return [x + Math.cos(angle) * reach * 0.6, y + Math.sin(angle) * reach];
    });
  const spikes = clip(canvas.mask().addPolygon(ring(r, r + (Math.floor(t * 12) % 2 === 0 ? 7 : 5) * open, 6)));
  const frame = spikes.minus(canvas.mask().addPolygon(ring(r * 0.62, r * 0.62, 6)));
  // A see-through shield: a spiked frame with a bright band, and whoever is behind still showing.
  canvas.fill(frame, C.energy);
  canvas.fill(inside(frame).and(canvas.mask().addPolygon(ring(r * 0.95, r * 0.95, 6))), C.flash);
}

/** Mystical Fire: a ring of flames spins out of the wand, widening as it goes. */
function drawMystical(canvas: Canvas, sprite: Sprite, pose: Pose, C: Colours): void {
  const t = pose.move;
  const [wx, wy] = place(sprite, pose, sprite.flame ?? sprite.emitter);
  const f = pose.facing;
  const far = clamp(t / 0.85, 0, 1);
  const x = wx + f * (6 + far * 11);
  const y = wy - 5 + far * 12;
  const reach = 3 + far * 8;
  const size = (t > 0.8 ? (1 - t) / 0.2 : 1) * (1.8 + far);
  if (size < 0.5) return;
  const fire = canvas.mask();
  const heads = canvas.mask();
  for (let n = 0; n < 6; n++) {
    const turn = f * t * 14 + (TAU * n) / 6;
    // Each flame trails two smaller ones round the ring.
    for (const [back, scale] of [[0.62, 0.35], [0.34, 0.65], [0, 1]]) {
      const angle = turn - f * back;
      const px = x + Math.cos(angle) * reach * 0.75;
      const py = y + Math.sin(angle) * reach;
      fire.addDisc(px, py, size * scale);
      if (scale === 1) heads.addDisc(px, py, size);
    }
  }
  const drawn = clip(fire);
  canvas.fill(drawn, C.energy);
  canvas.fill(inside(drawn).and(heads), C.flameHi);
}

/** The move it stops to use once a lap. */
function drawMove(canvas: Canvas, effect: Effect, kind: Move, sprite: Sprite, pose: Pose, C: Colours): void {
  if (pose.move < 0) return;
  if (kind === "pins") return drawPins(canvas, sprite, pose, C);
  if (kind === "shield") return drawShield(canvas, sprite, pose, C);
  if (kind === "mystical") return drawMystical(canvas, sprite, pose, C);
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

/** What a hopping water line throws at the top of its leap, and where from. */
interface Throw {
  /** The frames it's in the air, from the first. */
  from: number;
  length: number;
  start: Point;
  facing: 1 | -1;
}

function buildThrows(sprites: { ground: Sprite; leap: Sprite }, poses: readonly Pose[]): Throw[] {
  const throws: Throw[] = [];
  poses.forEach((pose, i) => {
    const before = poses[(i - 1 + FRAMES) % FRAMES];
    if (pose.move < THROW_AT || (before.move >= THROW_AT && before.move <= pose.move)) return;
    let length = 0;
    while (poses[(i + length) % FRAMES].move >= THROW_AT) length++;
    const start = place(pose.air ? sprites.leap : sprites.ground, pose, (pose.air ? sprites.leap : sprites.ground).emitter);
    throws.push({ from: i, length, start, facing: pose.facing });
  });
  return throws;
}

/** Water Shuriken for the last form: a spinning four-pointed star. Water Pulse for the others: a growing ring. */
function drawThrow(canvas: Canvas, thrown: Throw, index: number, star: boolean, C: Colours): void {
  const age = (index - thrown.from + FRAMES) % FRAMES;
  if (age >= thrown.length) return;
  const t = age / thrown.length;
  const f = thrown.facing;
  // It flies down to the ground and splashes there.
  const land: Point = [thrown.start[0] + f * 84, GROUND - 6];
  const flight = clamp(t / 0.8, 0, 1);
  const x = thrown.start[0] + (land[0] - thrown.start[0]) * flight;
  const y = thrown.start[1] + (land[1] - thrown.start[1]) * flight ** 1.5;
  if (t >= 0.8) {
    const since = (t - 0.8) / 0.2;
    for (let n = 0; n < 9; n++) {
      const turn = Math.PI + (Math.PI * n) / 8;
      const far = 4 + since * 11;
      const dx = land[0] + Math.cos(turn) * far;
      const dy = GROUND - 1 + Math.sin(turn) * far * 0.9;
      dot(canvas, dx, dy, C.energy);
      dot(canvas, dx, dy + 1, C.energy);
    }
    return;
  }
  // Drops trail behind it.
  for (const back of [0.1, 0.17, 0.24]) {
    if (flight < back) continue;
    const at = flight - back;
    dot(canvas, thrown.start[0] + (land[0] - thrown.start[0]) * at, thrown.start[1] + (land[1] - thrown.start[1]) * at ** 1.5, C.energy);
  }
  if (star) {
    const r = Math.min(9, 4 + age);
    const spin = age * 0.42 * f;
    const blade = (size: number): Mask => {
      const mask = canvas.mask();
      const corners: Point[] = [];
      for (let n = 0; n < 8; n++) {
        const reach = n % 2 === 0 ? size : size * 0.34;
        const turn = spin + (TAU * n) / 8;
        corners.push([x + Math.cos(turn) * reach, y + Math.sin(turn) * reach]);
      }
      return mask.addPolygon(corners);
    };
    const drawn = clip(blade(r).grown());
    canvas.fill(drawn, C.energy);
    canvas.fill(blade(r * 0.62).and(inside(drawn)), C.flash);
    return;
  }
  const r = 2.5 + flight * 4.5;
  const ring = canvas.mask().addDisc(x, y, r);
  canvas.fill(clip(ring.minus(canvas.mask().addDisc(x, y, r - 1.6))), C.energy);
  canvas.fill(clip(canvas.mask().addDisc(x, y, Math.max(0.5, r - 4))), C.energy);
}

function drawMarks(canvas: Canvas, sprite: Sprite, pose: Pose, marks: number, C: Colours): void {
  for (let n = 0; n < marks; n++) {
    const [x, y] = place(sprite, pose, [sprite.marks[0] + (n - (marks - 1) / 2) * 3, sprite.marks[1]]);
    dot(canvas, x, y, C.mark);
    dot(canvas, x, y + 1, C.mark);
  }
}

/** Where an Electro Ball is on each frame of its flight, from charging up to fizzling out. */
interface Ball {
  /** The frame it starts to charge, and the frame it's thrown. */
  charge: number;
  thrown: number;
  /** Its middle while it charges at the cheek. */
  at: Point;
  path: Point[];
  /** The frames after the throw where it hits the ground or a side. */
  hits: { age: number; at: Point }[];
}

/**
 * Electro Ball: it gathers at the cheek, is thrown, bounces along the ground and off
 * the sides of the frame, and fizzles out. Worked out once, frame by frame, so every
 * frame can be drawn on its own.
 */
function buildBalls(sprite: Sprite, poses: readonly Pose[], mood: Mood): Ball[] {
  const laps = LAPS[mood];
  const floor = GROUND - BALL_RADIUS;
  const left = MARGIN + BALL_RADIUS + 1;
  const right = WIDTH - MARGIN - BALL_RADIUS - 2;
  const frameAt = (lap: number, u: number) => (round(((lap + u - START + 1) * FRAMES) / laps) + FRAMES) % FRAMES;
  return Array.from({ length: laps }, (_, lap): Ball => {
    const charge = frameAt(lap, CHARGE_FROM);
    const thrown = frameAt(lap, THROW);
    const pose = poses[thrown];
    const [cx, cy] = place(sprite, pose, sprite.emitter);
    const at: Point = [cx + pose.facing * 3, cy - 3];
    let [x, y] = at;
    let vx = pose.facing * 2.6;
    let vy = -3.4;
    const path: Point[] = [];
    const hits: { age: number; at: Point }[] = [];
    for (let n = 0; n < BALL_LIFE; n++) {
      path.push([x, y]);
      vy += 0.26;
      x += vx;
      y += vy;
      if (y > floor) {
        y = floor - (y - floor) * 0.8;
        vy = -Math.abs(vy) * 0.8;
        hits.push({ age: n + 1, at: [x, GROUND] });
      }
      if (x < left || x > right) {
        x = x < left ? 2 * left - x : 2 * right - x;
        vx = -vx;
        hits.push({ age: n + 1, at: [x < WIDTH / 2 ? left - BALL_RADIUS : right + BALL_RADIUS, y] });
      }
    }
    return { charge, thrown, at, path, hits };
  });
}

function drawBall(canvas: Canvas, ball: Ball, index: number, C: Colours): void {
  const charging = (index - ball.charge + FRAMES) % FRAMES;
  const age = (index - ball.thrown + FRAMES) % FRAMES;
  let x: number;
  let y: number;
  let r = BALL_RADIUS;
  let fade = 0;
  if (age < BALL_LIFE) {
    [x, y] = ball.path[age];
    fade = Math.max(0, (age - (BALL_LIFE - BALL_FADE)) / BALL_FADE);
    r = BALL_RADIUS * (1 - 0.45 * fade);
    // A short trail behind it.
    for (const back of [2, 4]) {
      if (age < back || fade > 0.5) continue;
      const [tx, ty] = ball.path[age - back];
      dot(canvas, tx, ty, C.energy);
    }
  } else if (charging < (ball.thrown - ball.charge + FRAMES) % FRAMES) {
    [x, y] = ball.at;
    const total = (ball.thrown - ball.charge + FRAMES) % FRAMES;
    r = 1 + (BALL_RADIUS - 1) * (charging / total);
  } else {
    return;
  }
  // A burst of sparks where it bounces.
  for (const hit of ball.hits) {
    const since = age - hit.age;
    if (age >= BALL_LIFE || since < 0 || since > 4) continue;
    for (let n = 0; n < 6; n++) {
      const turn = Math.PI + (Math.PI * n) / 5 + (hit.at[1] < GROUND ? Math.PI / 2 : 0);
      const reach = 2 + since * 1.6;
      dot(canvas, hit.at[0] + Math.cos(turn) * reach, hit.at[1] - 1 + Math.sin(turn) * reach, C.energy);
    }
  }
  const cx = round(x);
  const cy = round(y);
  // Fizzling out, more and more of it drops away, in a pattern that shifts each frame.
  const keep = (px: number, py: number) => fade === 0 || ((px * 7 + py * 13 + index * 5) % 10) / 10 >= fade;
  const outer = canvas.mask().addDisc(cx, cy, r);
  const inner = canvas.mask().addDisc(cx, cy, Math.max(0, r - 1.5));
  const drawn = canvas.mask();
  for (let py = cy - 7; py <= cy + 7; py++) {
    for (let px = cx - 7; px <= cx + 7; px++) {
      if (px < MARGIN || px >= WIDTH - MARGIN || py < MARGIN || py >= HEIGHT - MARGIN) continue;
      if (outer.bits[py * WIDTH + px] && keep(px, py)) drawn.addPixel(px, py);
    }
  }
  canvas.fill(drawn, C.energy);
  // The bright core only where the ball surrounds it, so the edge always shows on both pages.
  if (fade < 0.6) {
    const edge = drawn.grown().minus(drawn);
    canvas.fill(inner.and(drawn).minus(edge.grown()), C.flash);
  }
  // Crackles round the edge, somewhere new each frame.
  if (fade < 0.8) {
    const turn = index * 2.4;
    for (const spin of [0, Math.PI]) {
      dot(canvas, cx + Math.cos(turn + spin) * (r + 2), cy + Math.sin(turn + spin) * (r + 2), C.energy);
    }
  }
}

/** Leave the edge of the frame clear, as every critter must. */
function clip(mask: Mask): Mask {
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      if (x < MARGIN || y < MARGIN || x >= WIDTH - MARGIN || y >= HEIGHT - MARGIN) mask.bits[y * WIDTH + x] = 0;
    }
  }
  return mask;
}

/** A shape that fades by dropping pixels, in a pattern that shifts each frame. */
function fadeOut(mask: Mask, fade: number, index: number): Mask {
  if (fade <= 0) return mask;
  for (let i = 0; i < mask.bits.length; i++) {
    if (mask.bits[i] && (((i % WIDTH) * 7 + Math.floor(i / WIDTH) * 13 + index * 5) % 10) / 10 < fade) mask.bits[i] = 0;
  }
  return mask;
}

/** A bright line with a coloured rim, so its edge shows on both pages. */
function glowLine(canvas: Canvas, line: Mask, C: Colours): void {
  canvas.fill(line.grown(), C.energy);
  canvas.fill(line, C.flash);
}

/**
 * The move it uses while it rests: Scratch for the fire line, Bubble for the water
 * line and Vine Whip for the grass line.
 */
function drawRestMove(canvas: Canvas, effect: Effect, sprite: Sprite, pose: Pose, index: number, C: Colours): void {
  if (pose.rest < 0 || effect === "electric") return;
  const t = pose.rest;
  const f = pose.facing;
  const size = sprite.height / 26;
  const [ex, ey] = place(sprite, pose, sprite.emitter);
  if (effect === "fire") {
    // Three claw marks rake down in front of it, one after another, then fade.
    const front = round(pose.x + f * (sprite.width / 2 + 4));
    const mid = ey + round(4 * size);
    const reach = round(7 * size);
    const fade = clamp((t - 0.6) / 0.4, 0, 1);
    for (let n = 0; n < 3; n++) {
      const drawn = clamp((t - n * 0.1) / 0.18, 0, 1);
      if (drawn <= 0) continue;
      const x0 = front + f * (n * 4 - 2);
      const top: Point = [x0 - f * 3, mid - reach];
      const end: Point = [x0 + f * (-3 + 6 * drawn), mid - reach + 2 * reach * drawn];
      const claw = clip(canvas.mask().addLine([top, end]));
      if (fade > 0) {
        const rim = fadeOut(claw.grown(), fade, index);
        canvas.fill(rim, C.energy);
      } else {
        glowLine(canvas, claw, C);
      }
    }
    return;
  }
  if (effect === "water") {
    // Bubbles float out of its mouth, wobble along, and pop one by one.
    const bubbles = 4;
    for (let n = 0; n < bubbles; n++) {
      const born = n * 0.12;
      const pops = 0.62 + n * 0.1;
      if (t < born || t > pops + 0.08) continue;
      const age = (Math.min(t, pops) - born) * 34;
      const r = Math.min(1 + age * 0.6, 2.4 + size + (n % 2));
      const x = ex + f * (4 + age * 1.5);
      const y = ey - 2 - age * 0.35 + Math.sin(age * 0.7 + n) * 1.4;
      if (t > pops) {
        // Popped: a few drops fly out from where it was.
        const spread = r + 1 + (t - pops) * 40;
        for (let k = 0; k < 6; k++) {
          dot(canvas, x + Math.cos((TAU * k) / 6) * spread, y + Math.sin((TAU * k) / 6) * spread, C.energy);
        }
        continue;
      }
      const ring = clip(canvas.mask().addDisc(x, y, r));
      const inside = canvas.mask().addDisc(x, y, r - 1);
      canvas.fill(ring.minus(inside), C.energy);
      dot(canvas, x - f * Math.max(0, r - 2), y - Math.max(0, r - 2), C.energy);
    }
    return;
  }
  // Two vines reach out of its back, rear up, lash forward with a crack, and pull back.
  const root: Point = sprite.vines ? place(sprite, pose, sprite.vines) : [ex - f * 2 * size, ey + 3 * size];
  const crack = 0.55;
  for (const [n, lag, spread] of [
    [0, 0, 0],
    [1, 0.06, 0.45],
  ] as const) {
    const u = clamp(t - lag, 0, 1);
    const grow = clamp(u / 0.2, 0, 1) * (u > 0.78 ? clamp((1 - u) / 0.22, 0, 1) : 1);
    if (grow <= 0) continue;
    const length = (24 + 6 * size) * grow * (n === 1 ? 0.8 : 1);
    // Straight up while it rears back, then a fast lash forward.
    const lash = smoothstep(clamp((u - 0.3) / (crack - 0.3), 0, 1));
    const angle = -1.9 + 2.1 * lash + spread * lash;
    const tip: Point = [root[0] + f * Math.cos(angle) * length, root[1] + Math.sin(angle) * length];
    const bend = angle - 0.9 * (1 - lash) - 0.6;
    const control: Point = [root[0] + f * Math.cos(bend) * length * 0.6, root[1] + Math.sin(bend) * length * 0.6];
    const points: Point[] = [];
    for (let k = 0; k <= 12; k++) {
      const s = k / 12;
      points.push([
        (1 - s) * (1 - s) * root[0] + 2 * (1 - s) * s * control[0] + s * s * tip[0],
        (1 - s) * (1 - s) * root[1] + 2 * (1 - s) * s * control[1] + s * s * tip[1],
      ]);
    }
    const vine = canvas.mask().addLine(points);
    canvas.sticker(clip(vine.add(vine.moved(0, 1))), C.energy, C.line);
    if (n === 0 && u >= crack && u < crack + 0.16) {
      const since = (u - crack) / 0.16;
      const burst = canvas.mask();
      for (let k = 0; k < 8; k++) {
        const turn = (TAU * k) / 8;
        const inner = 2 + since * 3;
        burst.addLine([
          [tip[0] + Math.cos(turn) * inner, tip[1] + Math.sin(turn) * inner],
          [tip[0] + Math.cos(turn) * (inner + 2), tip[1] + Math.sin(turn) * (inner + 2)],
        ]);
      }
      canvas.fill(clip(burst), C.energy);
    }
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
  const leaps = spec.stages.map((form, i) => (form.leap ? buildSprite(form.leap, keyIndex, C.line) : sprites[i]));
  const hops = spec.gait === "hop";
  const hasFlame = spec.effect === "fire";

  const prepare = perTraits((traits: Traits) => {
    const sprite = sprites[traits.stage];
    const poses = hops ? buildHops(sprite, traits.mood) : buildPoses(sprite, traits.mood, spec.effect !== "electric");
    return {
      poses,
      balls: spec.effect === "electric" ? buildBalls(sprite, poses, traits.mood) : [],
      throws: hops ? buildThrows({ ground: sprite, leap: leaps[traits.stage] }, poses) : [],
    };
  });

  function draw(index: number, traits: Traits): Uint8Array {
    const { poses, balls, throws } = prepare(traits);
    const pose = poses[index];
    const sprite = (pose.air ? leaps : sprites)[traits.stage];
    const canvas = new Canvas(WIDTH, HEIGHT);
    stampSprite(canvas, sprite, pose, sprite.pixels[pose.facing === 1 ? 0 : 1][pose.blink ? 1 : 0]);
    drawMarks(canvas, sprite, pose, traits.marks, C);
    if (hasFlame) drawFlame(canvas, sprite, pose, index, traits.stage === 3 ? 1 : 0, C);
    drawAmbient(canvas, spec.effect, sprite, pose, index, C);
    if (hops) for (const thrown of throws) drawThrow(canvas, thrown, index, traits.stage === 3, C);
    else drawMove(canvas, spec.effect, spec.moves?.[traits.stage] ?? "stream", sprite, pose, C);
    for (const ball of balls) drawBall(canvas, ball, index, C);
    drawRestMove(canvas, spec.effect, sprite, pose, index, C);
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
  const pose = (sprite: Sprite): Pose => ({ x: WIDTH / 2, top: GROUND - sprite.height + 1, facing: 1, blink: false, move: -1, rest: -1 });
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
