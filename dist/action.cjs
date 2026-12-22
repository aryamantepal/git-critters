"use strict";

// src/action/main.ts
var import_node_child_process = require("node:child_process");
var import_node_fs2 = require("node:fs");
var import_node_path = require("node:path");

// src/engine/contrast.ts
var LIGHT_PAGE = [255, 255, 255];
var DARK_PAGE = [13, 17, 23];
var MIN_EDGE_CONTRAST = 2;
function luminance(r, g, b) {
  const linear = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}
function contrast(a, b) {
  const la = luminance(a[0], a[1], a[2]);
  const lb = luminance(b[0], b[1], b[2]);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function showsOnBothPages(rgb, margin = 1) {
  return contrast(rgb, LIGHT_PAGE) >= MIN_EDGE_CONTRAST * margin && contrast(rgb, DARK_PAGE) >= MIN_EDGE_CONTRAST * margin;
}

// src/activity/languages.ts
var LANGUAGE_COLOURS = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  Java: "#b07219",
  C: "#555555",
  "C++": "#f34b7d",
  "C#": "#7355dd",
  Go: "#00ADD8",
  Rust: "#dea584",
  Ruby: "#701516",
  PHP: "#4F5D95",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  Dart: "#00B4AB",
  Shell: "#89e051",
  HTML: "#e34c26",
  CSS: "#663399",
  SCSS: "#c6538c",
  Lua: "#000080",
  Perl: "#0298c3",
  R: "#198CE7",
  Scala: "#c22d40",
  Haskell: "#5e5086",
  Elixir: "#8847B9",
  Clojure: "#db5855",
  Vue: "#41b883",
  "Jupyter Notebook": "#DA5B0B",
  "Objective-C": "#438eff",
  PowerShell: "#012456",
  Dockerfile: "#384d54",
  Makefile: "#427819",
  TeX: "#3D6117",
  MATLAB: "#e16737",
  Julia: "#a270ba",
  Zig: "#ec915c",
  Nix: "#7e7eff",
  OCaml: "#ef7a08",
  Svelte: "#ff3e00",
  Erlang: "#B83998",
  Groovy: "#4298b8",
  CoffeeScript: "#244776",
  "F#": "#b845fc",
  Elm: "#60B5CC",
  Astro: "#ff5a03"
};
function topLanguages(repos) {
  const counts = /* @__PURE__ */ new Map();
  for (const { fork, language } of repos) {
    if (fork || !language || !Object.hasOwn(LANGUAGE_COLOURS, language)) continue;
    counts.set(language, (counts.get(language) ?? 0) + 1);
  }
  return [...counts].sort(([a, countA], [b, countB]) => countB - countA || (a < b ? -1 : 1)).slice(0, 2).map(([language]) => language);
}

// src/activity/colourway.ts
var LANGUAGES_COLOURWAY = "languages";
var MIN_SATURATION = 0.12;
function toHsl(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255);
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const l = (high + low) / 2;
  if (high === low) return [0, 0, l];
  const d = high - low;
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = high === r ? (g - b) / d % 6 : high === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function toRgb([h, s, l]) {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(h / 60 % 2 - 1));
  const m = l - chroma / 2;
  const sextant = Math.floor(h / 60) % 6;
  const [r, g, b] = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x]
  ][sextant];
  return [r, g, b].map((v) => Math.round((v + m) * 255));
}
function toHex(hsl) {
  return `#${toRgb(hsl).map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
function turnFor(language, reference) {
  const target = language ? LANGUAGE_COLOURS[language] : void 0;
  if (!target) return 0;
  const [hue, saturation] = toHsl(target);
  return saturation < MIN_SATURATION ? 0 : hue - toHsl(reference)[0];
}
function nudgeToShow(hsl) {
  let [h, s, l] = hsl;
  const margin = MIN_EDGE_CONTRAST * 1.02;
  for (let step2 = 0; step2 < 100; step2++) {
    const rgb = toRgb([h, s, l]);
    if (contrast(rgb, LIGHT_PAGE) < margin) l = Math.max(0, l - 0.01);
    else if (contrast(rgb, DARK_PAGE) < margin) l = Math.min(1, l + 0.01);
    else break;
  }
  return [h, s, l];
}
function languageColourway(critter, languages) {
  const base = critter.colourways[0];
  const [top, second = top] = languages;
  const bodyTurn = turnFor(top, base.colours[critter.bodyColour]);
  const accentTurn = turnFor(second, base.colours[critter.accentColours[0]]);
  const colours = {};
  for (const name of critter.colourNames) {
    const original = base.colours[name];
    const turn = critter.fixedColours.includes(name) ? 0 : critter.accentColours.includes(name) ? accentTurn : bodyTurn;
    if (turn === 0) {
      colours[name] = original;
      continue;
    }
    const [h, s, l] = toHsl(original);
    let turned = [(h + turn + 360) % 360, s, l];
    if (critter.edgeColours.includes(name) && !showsOnBothPages(toRgb(turned), 1.02)) turned = nudgeToShow(turned);
    colours[name] = toHex(turned);
  }
  return { id: LANGUAGES_COLOURWAY, name: "My languages", colours };
}

// src/activity/egg.ts
var HATCH_AFTER = 25;
function crackLevelFor(contributions) {
  return Math.min(3, Math.floor(contributions * 4 / HATCH_AFTER));
}
function hasHatched(contributions) {
  return contributions >= HATCH_AFTER;
}
var POOL_EPOCH = "2026-11-14T00:00:00Z";
var HATCHLING_POOL = Object.freeze([
  // penguin and fox reached the v1 tag at 2026-11-16T22:46:07Z. Before that, v1 hatched from the first ten.
  { id: "dragon", introducedAt: POOL_EPOCH },
  { id: "axolotl", introducedAt: POOL_EPOCH },
  { id: "jellyfish", introducedAt: POOL_EPOCH },
  { id: "ghost", introducedAt: POOL_EPOCH },
  { id: "robot", introducedAt: POOL_EPOCH },
  { id: "cat", introducedAt: POOL_EPOCH },
  { id: "frog", introducedAt: POOL_EPOCH },
  { id: "mushroom", introducedAt: POOL_EPOCH },
  { id: "turtle", introducedAt: POOL_EPOCH },
  { id: "bat", introducedAt: POOL_EPOCH },
  { id: "penguin", introducedAt: "2026-11-16T22:46:07Z" },
  { id: "fox", introducedAt: "2026-11-16T22:46:07Z" },
  { id: "turkey", introducedAt: "2026-11-26T22:00:00Z" }
]);
var LEGACY_SURPRISE_POOL = Object.freeze(["dragon", "axolotl", "jellyfish", "ghost"]);
function hashLogin(login) {
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(login.toLowerCase())) {
    hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  }
  return hash;
}
function poolFor(addedAt, pool = HATCHLING_POOL) {
  if (!addedAt) return pool;
  const cutoff = Math.max(addedAt.getTime(), Date.parse(POOL_EPOCH));
  return pool.filter((entry) => Date.parse(entry.introducedAt) <= cutoff);
}
function hatchlingFromPool(pool, login) {
  return pool[hashLogin(login) % pool.length].id;
}
function hatchlingFor(login, addedAt) {
  return hatchlingFromPool(poolFor(addedAt), login);
}
function legacySurpriseFor(login) {
  return LEGACY_SURPRISE_POOL[hashLogin(login) % LEGACY_SURPRISE_POOL.length];
}

// src/activity/traits.ts
var STAGE_FROM = [100, 1e3, 5e3];
var MARKS_FROM = [7, 30, 100];
var LIVELY_FROM = 5;
var DAY_MS = 24 * 60 * 60 * 1e3;
function utcDay(date) {
  return date.toISOString().slice(0, 10);
}
function dayNumber(day) {
  return Date.parse(`${day}T00:00:00Z`) / DAY_MS;
}
function countAbove(thresholds, value) {
  return thresholds.filter((from) => value >= from).length;
}
function stageFor(lifetimeContributions2) {
  return countAbove(STAGE_FROM, lifetimeContributions2);
}
function longestStreak(days, today) {
  const last = dayNumber(utcDay(today));
  const active = days.filter((day) => day.contributionCount > 0).map((day) => dayNumber(day.date)).filter((number) => number <= last && number > last - 365).sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  active.forEach((number, i) => {
    run = i > 0 && number === active[i - 1] + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  return longest;
}
function marksFor(days, today) {
  return countAbove(MARKS_FROM, longestStreak(days, today));
}
function yesterday(today) {
  return utcDay(new Date(today.getTime() - DAY_MS));
}
function moodFor(days, today) {
  const count = days.find((day) => day.date === yesterday(today))?.contributionCount ?? 0;
  return count === 0 ? "resting" : count < LIVELY_FROM ? "steady" : "lively";
}
function traitsFor(activity, today) {
  return {
    stage: stageFor(activity.lifetimeContributions),
    marks: marksFor(activity.days, today),
    mood: moodFor(activity.days, today)
  };
}

// src/engine/mask.ts
var Mask = class _Mask {
  width;
  height;
  bits;
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.bits = new Uint8Array(width * height);
  }
  blank() {
    return new _Mask(this.width, this.height);
  }
  /** Switch on every pixel that is on in `other`. */
  add(other) {
    const { bits } = this;
    const from = other.bits;
    for (let i = 0; i < bits.length; i++) bits[i] |= from[i];
    return this;
  }
  /** A new mask of the pixels on in both this and `other`. */
  and(other) {
    const out = this.blank();
    for (let i = 0; i < out.bits.length; i++) out.bits[i] = this.bits[i] & other.bits[i];
    return out;
  }
  /** A new mask of the pixels on in this but not in `other`. */
  minus(other) {
    const out = this.blank();
    for (let i = 0; i < out.bits.length; i++) out.bits[i] = this.bits[i] & (other.bits[i] ^ 1);
    return out;
  }
  /** A new mask grown by one pixel, without corners, for clean pixel-art outlines. */
  grown() {
    const { width, height, bits } = this;
    const out = this.blank();
    const to = out.bits;
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i++) {
        if (!bits[i]) continue;
        to[i] = 1;
        if (x > 0) to[i - 1] = 1;
        if (x < width - 1) to[i + 1] = 1;
        if (y > 0) to[i - width] = 1;
        if (y < height - 1) to[i + width] = 1;
      }
    }
    return out;
  }
  /** A new mask shifted by whole pixels. Whatever leaves the grid is dropped. */
  moved(dx, dy) {
    const { width, height, bits } = this;
    const out = this.blank();
    for (let y = Math.max(0, -dy); y < Math.min(height, height - dy); y++) {
      for (let x = Math.max(0, -dx); x < Math.min(width, width - dx); x++) {
        out.bits[(y + dy) * width + x + dx] = bits[y * width + x];
      }
    }
    return out;
  }
  addDisc(x, y, radius) {
    const { width, height, bits } = this;
    const x0 = Math.max(0, Math.trunc(x - radius - 1));
    const x1 = Math.min(width, Math.trunc(x + radius + 2));
    const y0 = Math.max(0, Math.trunc(y - radius - 1));
    const y1 = Math.min(height, Math.trunc(y + radius + 2));
    const limit = radius * radius;
    for (let gy = y0; gy < y1; gy++) {
      const dy2 = (gy - y) * (gy - y);
      for (let gx = x0; gx < x1; gx++) {
        if ((gx - x) * (gx - x) + dy2 <= limit) bits[gy * width + gx] = 1;
      }
    }
    return this;
  }
  addPixel(x, y) {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
      this.bits[y * this.width + x] = 1;
    }
    return this;
  }
  addRow(x0, y, x1) {
    if (y < 0 || y >= this.height) return;
    const from = Math.max(0, Math.min(x0, x1));
    const to = Math.min(this.width - 1, Math.max(x0, x1));
    for (let x = from; x <= to; x++) this.bits[y * this.width + x] = 1;
  }
  /** Fill a polygon with hard pixel edges: vertices snap down to whole pixels. */
  addPolygon(points) {
    const xs = points.map((p) => Math.trunc(p[0]));
    const ys = points.map((p) => Math.trunc(p[1]));
    const edges = [];
    let top = this.height - 1;
    let bottom = 0;
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      if (xs[i] === xs[j] && ys[i] === ys[j]) continue;
      const low = Math.min(ys[i], ys[j]);
      const high = Math.max(ys[i], ys[j]);
      top = Math.min(top, low);
      bottom = Math.max(bottom, high);
      if (low === high) {
        this.addRow(xs[i], low, xs[j]);
      } else {
        edges.push({ y0: ys[i], x0: xs[i], low, high, slope: (xs[j] - xs[i]) / (ys[j] - ys[i]) });
      }
    }
    top = Math.max(0, top);
    bottom = Math.min(this.height, bottom);
    const crossings = [];
    for (let y = top; y <= bottom; y++) {
      crossings.length = 0;
      for (const edge of edges) {
        if (y < edge.low || y > edge.high) continue;
        const x = (y - edge.y0) * edge.slope + edge.x0;
        crossings.push(x);
        if (y === edge.high && y < bottom) crossings.push(x);
      }
      crossings.sort((a, b) => a - b);
      let next = 0;
      for (let i = 1; i < crossings.length; i += 2) {
        const end = Math.ceil(crossings[i] - 0.5);
        if (end < next) continue;
        const start = Math.max(next, Math.floor(crossings[i - 1] + 0.5));
        if (end < start) continue;
        this.addRow(start, y, end);
        next = end + 1;
      }
    }
    return this;
  }
  /** Draw connected one-pixel lines. Points snap down to whole pixels. */
  addLine(points) {
    for (let i = 0; i + 1 < points.length; i++) {
      let x = Math.trunc(points[i][0]);
      let y = Math.trunc(points[i][1]);
      const x1 = Math.trunc(points[i + 1][0]);
      const y1 = Math.trunc(points[i + 1][1]);
      const dx = Math.abs(x1 - x);
      const dy = Math.abs(y1 - y);
      const stepX = x1 >= x ? 1 : -1;
      const stepY = y1 >= y ? 1 : -1;
      if (dx > dy) {
        let error = 2 * dy - dx;
        for (let n = 0; n < dx; n++) {
          this.addPixel(x, y);
          if (error >= 0) {
            y += stepY;
            error -= 2 * dx;
          }
          error += 2 * dy;
          x += stepX;
        }
      } else {
        let error = 2 * dx - dy;
        for (let n = 0; n < dy; n++) {
          this.addPixel(x, y);
          if (error >= 0) {
            x += stepX;
            error -= 2 * dy;
          }
          error += 2 * dx;
          y += stepY;
        }
      }
      if (i + 2 === points.length) this.addPixel(x1, y1);
    }
    return this;
  }
};

// src/engine/canvas.ts
function parseArt(text, key) {
  const rows = text.trim().split("\n");
  const width = rows[0].length;
  const pixels = new Uint8Array(width * rows.length);
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`art row ${y} is ${row.length} wide, not ${width}`);
    for (let x = 0; x < width; x++) {
      if (row[x] === ".") continue;
      const colour = key[row[x]];
      if (colour === void 0) throw new Error(`art uses unknown colour "${row[x]}"`);
      pixels[y * width + x] = colour;
    }
  });
  return { width, height: rows.length, pixels };
}
function flipArt(art) {
  const pixels = new Uint8Array(art.pixels.length);
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      pixels[y * art.width + (art.width - 1 - x)] = art.pixels[y * art.width + x];
    }
  }
  return { ...art, pixels };
}
var Canvas = class {
  width;
  height;
  pixels;
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height);
  }
  mask() {
    return new Mask(this.width, this.height);
  }
  fill(mask, colour) {
    const { pixels } = this;
    const { bits } = mask;
    for (let i = 0; i < pixels.length; i++) if (bits[i]) pixels[i] = colour;
  }
  /** Fill a mask with a one-pixel outline around it, like a sticker. */
  sticker(mask, colour, line) {
    this.fill(mask.grown(), line);
    this.fill(mask, colour);
  }
  stampArt(art, left, top, line) {
    const shape = this.mask();
    for (let y = 0; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        if (art.pixels[y * art.width + x]) shape.addPixel(left + x, top + y);
      }
    }
    this.fill(shape.grown(), line);
    for (let y = 0; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        const colour = art.pixels[y * art.width + x];
        const at = (top + y) * this.width + left + x;
        if (colour && at >= 0 && at < this.pixels.length) this.pixels[at] = colour;
      }
    }
  }
  /**
   * GIF transparency is all or nothing, so the outermost pixels alone decide how
   * a sprite reads against the page. Swap any that would get lost for ones that
   * show on both light and dark. Each entry maps a colour to its replacement.
   */
  strengthenEdges(swaps) {
    const empty = this.mask();
    const { pixels } = this;
    for (let i = 0; i < pixels.length; i++) empty.bits[i] = pixels[i] === 0 ? 1 : 0;
    const air = empty.grown().bits;
    for (let i = 0; i < pixels.length; i++) {
      if (!air[i]) continue;
      for (const [from, to] of swaps) {
        if (pixels[i] === from) {
          pixels[i] = to;
          break;
        }
      }
    }
  }
  /**
   * Copy this sprite onto a frame at a whole-pixel offset, so it never shimmers.
   * Throws if it would leave the frame or come closer than `margin` to the edge.
   */
  stampOnto(frame, offsetX, offsetY, margin) {
    const { width, height, pixels } = this;
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i++) {
        if (!pixels[i]) continue;
        const fx = x + offsetX;
        const fy = y + offsetY;
        if (fx < margin || fy < margin || fx >= frame.width - margin || fy >= frame.height - margin) {
          throw new Error(`sprite pixel at ${fx},${fy} is outside the ${frame.width}x${frame.height} frame`);
        }
        frame.pixels[fy * frame.width + fx] = pixels[i];
      }
    }
  }
};

// src/engine/motion.ts
var TAU = 2 * Math.PI;
function clamp(value, low, high) {
  return Math.min(Math.max(value, low), high);
}
function round(value) {
  const rounded = Math.round(value);
  return Math.abs(value % 1) === 0.5 && rounded % 2 !== 0 ? rounded - 1 : rounded;
}
function scatter(n, seed) {
  return n * seed % 1;
}
function catmullRom(p0, p1, p2, p3, f) {
  return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3);
}
function closedSpline(points, t) {
  const n = points.length;
  const u = t * n;
  const i = Math.floor(u);
  const f = u - i;
  const at = (k) => points[(i + k + n) % n];
  return [
    catmullRom(at(-1)[0], at(0)[0], at(1)[0], at(2)[0], f),
    catmullRom(at(-1)[1], at(0)[1], at(1)[1], at(2)[1], f)
  ];
}
function openSpline(rows, samples) {
  const n = rows.length;
  const columns = rows[0].length;
  const out = Array.from({ length: columns }, () => new Float64Array(samples));
  for (let s = 0; s < samples; s++) {
    const u = samples === 1 ? 0 : s * (n - 1) / (samples - 1);
    const i = Math.min(Math.trunc(u), n - 2);
    const f = u - i;
    const at = (k) => rows[Math.min(Math.max(i + k, 0), n - 1)];
    for (let c = 0; c < columns; c++) {
      out[c][s] = catmullRom(at(-1)[c], at(0)[c], at(1)[c], at(2)[c], f);
    }
  }
  return out;
}
function smooth(values, width) {
  const kernel = Array.from({ length: width }, (_, i) => 0.5 - 0.5 * Math.cos(TAU * (i + 1) / (width + 1)));
  const total = kernel.reduce((sum, v) => sum + v, 0);
  const n = values.length;
  const half = (width - 1) / 2;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let k = 0; k < width; k++) sum += kernel[k] / total * values[(i + k - half + n) % n];
    out[i] = sum;
  }
  return out;
}
function gradient(values) {
  const n = values.length;
  const out = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) out[i] = (values[i + 1] - values[i - 1]) / 2;
  out[0] = values[1] - values[0];
  out[n - 1] = values[n - 1] - values[n - 2];
  return out;
}
function flightPath(waypoints, frames, laps = 1) {
  const x = new Float64Array(frames);
  const y = new Float64Array(frames);
  for (let i = 0; i < frames; i++) {
    [x[i], y[i]] = closedSpline(waypoints, laps * i / frames % 1);
  }
  const vx = new Float64Array(frames);
  const vy = new Float64Array(frames);
  for (let i = 0; i < frames; i++) {
    const next = (i + 1) % frames;
    const previous = (i - 1 + frames) % frames;
    vx[i] = (x[next] - x[previous]) / 2;
    vy[i] = (y[next] - y[previous]) / 2;
  }
  return { x, y, vx, vy };
}
function yawFromTravel(vx, rest, fullSpeed, width) {
  const target = vx.map((v) => Math.PI / 2 - (Math.PI / 2 - rest) * clamp(v / fullSpeed, -1, 1));
  return smooth(target, width);
}
function cumulativePhase(rate, cycles) {
  const total = rate.reduce((sum2, v) => sum2 + v, 0);
  const out = new Float64Array(rate.length);
  let sum = 0;
  for (let i = 0; i < rate.length; i++) {
    sum += rate[i] * cycles / total;
    out[i] = TAU * sum;
  }
  return out;
}
function project(view, x, y, z = 0) {
  const cp = Math.cos(view.pitch);
  const sp = Math.sin(view.pitch);
  const px = x * cp - y * sp;
  const py = x * sp + y * cp;
  const cy = Math.cos(view.yaw);
  const sy = Math.sin(view.yaw);
  const depth = px * sy + z * cy;
  return [px * cy - z * sy + view.origin, -py + view.elevation * depth + view.origin];
}

// src/engine/traits.ts
var DEFAULT_TRAITS = { stage: 3, marks: 0, mood: "steady" };
var STAGE_SCALE = [0.55, 0.7, 0.85, 1];
var PACE = { resting: 0.5, steady: 1, lively: 1.4 };
function traitsKey(traits) {
  return `${traits.stage}${traits.marks}${traits.mood}`;
}
function cyclesFor(mood, steady) {
  return Math.max(1, Math.round(steady * PACE[mood]));
}
function blinkFrames(mood, starts, frames) {
  const length = mood === "resting" ? 14 : 3;
  const shut = /* @__PURE__ */ new Set();
  for (const start of starts) for (let n = 0; n < length; n++) shut.add((start + n) % frames);
  return shut;
}
function roam(waypoints, mood, frames) {
  if (mood === "lively") return flightPath(waypoints, frames, 2);
  if (mood === "steady") return flightPath(waypoints, frames);
  const cx = waypoints.reduce((sum, p) => sum + p[0], 0) / waypoints.length;
  const cy = waypoints.reduce((sum, p) => sum + p[1], 0) / waypoints.length;
  const near = waypoints.map((p) => [cx + (p[0] - cx) * 0.3, cy + (p[1] - cy) * 0.3]);
  return flightPath(near, frames);
}
function perTraits(build) {
  let key = "";
  let value;
  return (traits) => {
    const next = traitsKey(traits);
    if (next !== key || value === void 0) {
      value = build(traits);
      key = next;
    }
    return value;
  };
}

// src/engine/critter.ts
var SCALE = 4;
function defineCritter(definition) {
  let cacheKey = "";
  let cache = [];
  return {
    ...definition,
    draw: (index, traits = DEFAULT_TRAITS) => definition.draw(index, traits),
    frame(index, traits = DEFAULT_TRAITS) {
      const key = traitsKey(traits);
      if (key !== cacheKey) {
        cache = new Array(definition.frames);
        cacheKey = key;
      }
      const i = (index % definition.frames + definition.frames) % definition.frames;
      return cache[i] ??= definition.draw(i, traits);
    }
  };
}
function colourIndexes(names) {
  return Object.fromEntries(names.map((name, i) => [name, i + 1]));
}
function paletteOf(critter, colourway) {
  const way = typeof colourway === "string" ? critter.colourways.find((c) => c.id === colourway) : colourway;
  if (!way) throw new Error(`${critter.name} has no colourway "${colourway}"`);
  const palette = new Uint8Array((critter.colourNames.length + 1) * 3);
  critter.colourNames.forEach((name, i) => {
    const hex = way.colours[name];
    for (let c = 0; c < 3; c++) {
      palette[(i + 1) * 3 + c] = Number.parseInt(hex.slice(1 + c * 2, 3 + c * 2), 16);
    }
  });
  return palette;
}

// src/critters/egg.ts
var WIDTH = 180;
var HEIGHT = 120;
var FRAMES = 96;
var MARGIN = 2;
var LOCAL_WIDTH = 56;
var LOCAL_HEIGHT = 64;
var MIDDLE = 28;
var TOP = 5;
var SHELL_HEIGHT = 50;
var SHELL_HALF_WIDTH = 21;
var BOTTOM = TOP + SHELL_HEIGHT - 1;
var FLOOR = 90;
var ACTIVE = 0.62;
var TWINKLE = [0, 1, 2, 3, 2, 1];
var GLOW_BEAT = 24;
var LEAN = { resting: 2.5, steady: 3.5, lively: 4.5 };
var HOP = 4;
var COLOUR_NAMES = ["rim", "shell", "shellHi", "shellLo", "speck", "crack", "glow", "gleam"];
var C = colourIndexes(COLOUR_NAMES);
var SPECKS = [
  [4, 7, 2, 2],
  [-4, 10, 2, 1],
  [12, 13, 2, 2],
  [-9, 17, 3, 2],
  [7, 19, 2, 1],
  [-16, 22, 2, 2],
  [16, 24, 2, 2],
  [0, 26, 3, 2],
  [-11, 31, 2, 1],
  [10, 32, 2, 2],
  [-3, 36, 3, 2],
  [-15, 38, 2, 1],
  [14, 38, 2, 1],
  [3, 42, 2, 1]
];
var CRACKS = [
  { from: 1, glow: true, points: [[1, 3], [4, 7], [2, 10], [6, 14]] },
  { from: 2, glow: true, points: [[6, 14], [5, 18], [9, 22]] },
  { from: 2, glow: false, points: [[-15, 30], [-10, 28], [-9, 33], [-4, 31]] },
  { from: 2, glow: false, points: [[12, 36], [9, 38], [10, 42]] },
  { from: 3, glow: true, points: [[-19, 27], [-13, 22], [-8, 29], [-2, 21], [4, 30], [10, 22], [19, 28]] }
];
function poseAt(index, mood) {
  const bursts = cyclesFor(mood, 2);
  const length = FRAMES / bursts;
  const at = index % length / length;
  const swing = at < ACTIVE ? Math.sin(Math.PI * at / ACTIVE) ** 2 * Math.sin(TAU * 2 * at / ACTIVE) : 0;
  const hopAt = (at - 0.7) / 0.24;
  return {
    lean: LEAN[mood] * swing,
    hop: mood === "lively" && hopAt > 0 && hopAt < 1 ? HOP * Math.sin(Math.PI * hopAt) : 0,
    twinkle: TWINKLE[index % TWINKLE.length],
    glowing: Math.sin(TAU * index / GLOW_BEAT) > 0
  };
}
function shellMask(canvas) {
  const shell = canvas.mask();
  for (let row = 0; row < SHELL_HEIGHT; row++) {
    const s = (row + 0.5) / SHELL_HEIGHT * 2 - 1;
    const half = SHELL_HALF_WIDTH * Math.sqrt(1 - s * s) * (1 + 0.14 * s);
    for (let x = 0; x < LOCAL_WIDTH; x++) if (Math.abs(x + 0.5 - MIDDLE) <= half) shell.addPixel(x, TOP + row);
  }
  return shell;
}
function stroke(mask, points) {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let n = 0; n <= steps; n++) {
      mask.addPixel(MIDDLE + round(x0 + (x1 - x0) * n / steps), TOP + round(y0 + (y1 - y0) * n / steps));
    }
  }
  return mask;
}
function drawShell(level, pose) {
  const canvas = new Canvas(LOCAL_WIDTH, LOCAL_HEIGHT);
  const shell = shellMask(canvas);
  canvas.fill(shell, C.shell);
  canvas.fill(shell.minus(shell.moved(-3, -2)), C.shellLo);
  canvas.fill(shell.minus(shell.moved(2, 2)), C.shellHi);
  const gloss = canvas.mask();
  for (let y = 0; y < LOCAL_HEIGHT; y++) {
    for (let x = 0; x < LOCAL_WIDTH; x++) {
      const across = (x + 0.5 - MIDDLE + 9.5) / 3.2;
      const down = (y + 0.5 - TOP - 14) / 6.5;
      if (across * across + down * down <= 1) gloss.addPixel(x, y);
    }
  }
  gloss.addPixel(MIDDLE - 12, TOP + 23).addPixel(MIDDLE - 12, TOP + 24);
  canvas.fill(gloss.and(shell), C.shellHi);
  const specks = canvas.mask();
  for (const [dx, dy, width, height] of SPECKS) {
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) specks.addPixel(MIDDLE + dx + x, TOP + dy + y);
  }
  canvas.fill(specks.and(shell), C.speck);
  const thin = canvas.mask();
  const lit = canvas.mask();
  for (const crack of CRACKS) {
    if (crack.from <= level) stroke(crack.glow && level === 3 ? lit : thin, crack.points);
  }
  if (pose.glowing) lit.add(lit.moved(0, 1));
  canvas.fill(thin.add(lit.grown().minus(lit)).and(shell), C.crack);
  canvas.fill(lit.and(shell), C.glow);
  const gleam = canvas.mask();
  if (pose.twinkle > 0) {
    gleam.addPixel(MIDDLE - 10, TOP + 8);
    for (let n = 1; n < pose.twinkle; n++) {
      gleam.addPixel(MIDDLE - 10 + n, TOP + 8).addPixel(MIDDLE - 10 - n, TOP + 8);
      gleam.addPixel(MIDDLE - 10, TOP + 8 + n).addPixel(MIDDLE - 10, TOP + 8 - n);
    }
  }
  canvas.fill(gleam.and(shell), C.gleam);
  return canvas;
}
function draw(index, traits) {
  const pose = poseAt(index, traits.mood);
  const upright = drawShell(traits.stage, pose);
  const rocked = new Canvas(LOCAL_WIDTH, LOCAL_HEIGHT);
  for (let y = TOP; y <= BOTTOM; y++) {
    const shift = round(pose.lean * (BOTTOM - y) / SHELL_HEIGHT);
    for (let x = 0; x < LOCAL_WIDTH; x++) {
      const colour = upright.pixels[y * LOCAL_WIDTH + x];
      if (colour) rocked.pixels[y * LOCAL_WIDTH + x + shift] = colour;
    }
  }
  const sprite = new Canvas(LOCAL_WIDTH, LOCAL_HEIGHT);
  const solid2 = sprite.mask();
  rocked.pixels.forEach((colour, i) => solid2.bits[i] = colour ? 1 : 0);
  sprite.fill(solid2.grown(), C.rim);
  rocked.pixels.forEach((colour, i) => {
    if (colour) sprite.pixels[i] = colour;
  });
  const frame = new Canvas(WIDTH, HEIGHT);
  sprite.stampOnto(frame, WIDTH / 2 - MIDDLE, FLOOR - (BOTTOM + 1) - round(pose.hop), MARGIN);
  return frame.pixels;
}
var FRESH_EGG = { stage: 0, marks: 0, mood: "steady" };
var egg = defineCritter({
  id: "egg",
  name: "Egg",
  blurb: "A speckled egg that rocks from side to side.",
  alt: "Animated pixel art of a speckled egg rocking gently from side to side",
  width: WIDTH,
  height: HEIGHT,
  frames: FRAMES,
  delayMs: 60,
  poster: 9,
  colourNames: COLOUR_NAMES,
  bodyColour: "shell",
  accentColours: ["speck"],
  fixedColours: ["glow", "gleam"],
  edgeColours: ["rim"],
  colourways: [
    {
      id: "cream",
      name: "Cream",
      colours: {
        rim: "#a86f32",
        shell: "#f5dba6",
        shellHi: "#fff4d4",
        shellLo: "#dcb374",
        speck: "#c4553a",
        crack: "#8c5a2e",
        glow: "#ffd23f",
        gleam: "#ffffff"
      }
    }
  ],
  draw
});

// src/engine/body.ts
function tubeMask(canvas, view, spine, include) {
  const body = canvas.mask();
  for (let i = 0; i < spine.x.length; i++) {
    if (!include(i)) continue;
    const [sx, sy] = project(view, spine.x[i], spine.y[i], spine.z[i]);
    body.addDisc(sx, sy, spine.radius[i]);
  }
  return body;
}
function drawTube(canvas, view, spine, colours, include, hasBelly) {
  const { x, y, z, radius } = spine;
  const dx = gradient(x);
  const dy = gradient(y);
  const body = tubeMask(canvas, view, spine, include);
  const bellyArea = canvas.mask();
  for (let i = 0; i < x.length; i++) {
    if (!include(i) || !hasBelly(i)) continue;
    const r = radius[i];
    const length = Math.hypot(dx[i], dy[i]);
    const [bx, by] = project(
      view,
      x[i] + -dy[i] / length * r * 0.72,
      y[i] + dx[i] / length * r * 0.72,
      z[i]
    );
    bellyArea.addDisc(bx, by, r * 0.6);
  }
  if (colours.line !== void 0) canvas.fill(body.grown(), colours.line);
  canvas.fill(body, colours.fill);
  canvas.fill(body.minus(body.moved(0, -2)), colours.low);
  canvas.fill(body.minus(body.moved(0, 1)), colours.high);
  const belly = body.and(bellyArea);
  canvas.fill(belly, colours.belly);
  canvas.fill(belly.minus(body.moved(0, -1)), colours.bellyLow);
}
function drawLimb(canvas, view, points, z, r0, r1, colours) {
  const steps = 10;
  const [xs, ys] = openSpline(points, steps);
  const screen = Array.from(xs, (x, i) => project(view, x, ys[i], z));
  const limb = canvas.mask();
  screen.forEach(([sx, sy], i) => limb.addDisc(sx, sy, r0 + (r1 - r0) * i / (steps - 1)));
  const [endX, endY] = screen[steps - 1];
  const [backX, backY] = screen[steps - 3];
  const length = Math.hypot(endX - backX, endY - backY) || 1;
  const dx = (endX - backX) / length;
  const dy = (endY - backY) / length;
  const claws = canvas.mask();
  for (const spread of [-1.2, 0, 1.2]) {
    claws.addPixel(round(endX + dx * (r1 + 1.2) - dy * spread), round(endY + dy * (r1 + 1.2) + dx * spread));
  }
  canvas.fill(canvas.mask().add(limb).add(claws).grown(), colours.line);
  canvas.fill(limb, colours.fill);
  canvas.fill(claws, colours.claw);
}
function makeSparks(count, frames, spawnAt, { life, vx, vy }) {
  return Array.from({ length: count }, (_, n) => {
    const birth = (Math.floor(n * frames / count) + round(scatter(n, 0.618034) * 4)) % frames;
    const [x, y] = spawnAt(birth);
    return {
      birth,
      life: life[0] + round(scatter(n, 0.754878) * (life[1] - life[0])),
      x,
      y,
      vx: vx[0] + scatter(n, 0.56984) * (vx[1] - vx[0]),
      vy: vy[1] - scatter(n, 0.438744) * (vy[1] - vy[0])
    };
  });
}
function forEachSpark(sparks, index, frames, visit) {
  for (const spark of sparks) {
    const age = (index - spark.birth + frames) % frames;
    if (age < spark.life) {
      visit(round(spark.x + spark.vx * age), round(spark.y + spark.vy * age), age / spark.life);
    }
  }
}
function bandPositions(from, gap, scale, count) {
  return Array.from({ length: count }, (_, n) => from + n * gap / scale);
}
function drawBands(canvas, view, spine, positions, body, colour) {
  const dx = gradient(spine.x);
  const dy = gradient(spine.y);
  const bands = canvas.mask();
  for (const u of positions) {
    const i = Math.trunc(u * (spine.x.length - 1));
    const length = Math.hypot(dx[i], dy[i]);
    const [nx, ny] = [dy[i] / length, -dx[i] / length];
    const edge = (side) => project(
      view,
      spine.x[i] + nx * spine.radius[i] * side,
      spine.y[i] + ny * spine.radius[i] * side,
      spine.z[i]
    );
    const [[x0, y0], [x1, y1]] = [edge(-0.1), edge(1.4)];
    bands.addLine([[x0, y0], [x1, y1]]).addLine([[x0 + 1, y0], [x1 + 1, y1]]);
  }
  canvas.fill(bands.and(body), colour);
}

// src/critters/axolotl.ts
var WIDTH2 = 180;
var HEIGHT2 = 120;
var FRAMES2 = 200;
var MARGIN2 = 2;
var SWIM_CYCLES = 14;
var GILL_CYCLES = 9;
var BUBBLES = 22;
var LOCAL = 130;
var ORIGIN = LOCAL / 2;
var REST_YAW = 12 * Math.PI / 180;
var WAYPOINTS = [
  [46, 74],
  [76, 42],
  [112, 58],
  [134, 36],
  [138, 76],
  [110, 90],
  [78, 72],
  [58, 92],
  [38, 56]
];
var COLOUR_NAMES2 = [
  "rim",
  "line",
  "body",
  "bodyHi",
  "bodyLo",
  "belly",
  "bellyLo",
  "fin",
  "gill",
  "gillHi",
  "blush",
  "eye",
  "white",
  "toe",
  "bubble"
];
var C2 = colourIndexes(COLOUR_NAMES2);
var ART_KEY = {
  o: C2.body,
  h: C2.bodyHi,
  s: C2.bodyLo,
  c: C2.belly,
  d: C2.bellyLo,
  b: C2.blush,
  k: C2.eye,
  w: C2.white,
  n: C2.line
};
var HEAD_SIDE = parseArt(
  `
.........oooooo.........
......oooohhhhhooo......
....ooohhhhhhhhhhooo....
...oohhhhhhhhhooooooo...
..ooohhhoooooooooooooo..
..oooooooooooowkkoooooo.
.ooooooooooooookkkoooooo
.ooooooooooooookkkoooooo
.ooooooooobbbooooooooooo
.sooooooonnooooooooooooo
.ssooooooooonnnnnnnnnnnn
..ssssooocccccccccccccc.
...ssssscccccccccccccc..
.....ssdddddddddddddd...
........dddddddddd......
`,
  ART_KEY
);
var HEAD_SIDE_ANCHOR = [6, 8];
var HEAD_FRONT = parseArt(
  `
........ooooooo........
.....ooohhhhhhhooo.....
...oohhhhhhhhhhhhhoo...
..oohhhhhhhhhhhhhhhoo..
.ooooooooooooooooooooo.
.oookkoooooooooookkooo.
ooookwoooooooooookwoooo
ooookkoooooooooookkoooo
oobbbooooooooooooobbboo
.ooooonooooooooonooooo.
.sooooonnnnnnnnnooooos.
..ssoooocccccccooooss..
....ssssdddddddssss....
`,
  ART_KEY
);
var HEAD_FRONT_ANCHOR = [11, 8];
function withEyeShut(art) {
  const pixels = art.pixels.slice();
  const columns = /* @__PURE__ */ new Set();
  for (let y = 5; y < 8; y++) {
    for (let x = 0; x < art.width; x++) {
      const at = y * art.width + x;
      if (pixels[at] === C2.white || pixels[at] === C2.eye) {
        pixels[at] = C2.body;
        columns.add(x);
      }
    }
  }
  for (const x of columns) pixels[6 * art.width + x] = C2.line;
  return { ...art, pixels };
}
var HEADS = {
  side: HEAD_SIDE,
  sideLeft: flipArt(HEAD_SIDE),
  blink: withEyeShut(HEAD_SIDE),
  blinkLeft: flipArt(withEyeShut(HEAD_SIDE)),
  front: HEAD_FRONT
};
var SPINE = [
  [13, 1, 5.2],
  [8, 0, 6.2],
  [1, 0, 6.6],
  [-6, 0, 5.8],
  [-13, 0, 3.9],
  [-20, 0.5, 2.5],
  [-27, 1, 1.5],
  [-33, 2, 0.7]
];
var SAMPLES = 70;
var HIP = 3 / 7;
var SPINES = STAGE_SCALE.map((k) => openSpline(SPINE.map(([x, y, r]) => [x * k, y * k, r * k]), SAMPLES));
var SPINE_U = Float64Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1));
var TAIL_WEIGHT = SPINE_U.map((u) => clamp((u - HIP * 0.5) / (1 - HIP * 0.5), 0, 1) ** 1.4);
var SPECKLES = [0.2, 0.3, 0.42, 0.52, 0.62];
var BANDS_FROM = 0.28;
var BAND_GAP = 0.09;
var LIMB_OFFSET = 5;
var GILLS = [
  [1.3, 12],
  [0.85, 14],
  [0.4, 13]
];
function buildPoses({ mood }) {
  const { x, y, vx, vy } = roam(WAYPOINTS, mood, FRAMES2);
  const yaw = yawFromTravel(vx, REST_YAW, 0.6, 9);
  const pitch = smooth(vy.map((v) => clamp(-v * 0.3, -0.28, 0.28)), 11);
  const blinks = blinkFrames(mood, [20, 96, 150], FRAMES2);
  const swim = cyclesFor(mood, SWIM_CYCLES);
  const gill = cyclesFor(mood, GILL_CYCLES);
  return Array.from({ length: FRAMES2 }, (_, i) => ({
    x: x[i],
    y: y[i],
    swim: TAU * swim * i / FRAMES2,
    gill: TAU * gill * i / FRAMES2,
    blink: blinks.has(i),
    view: { yaw: yaw[i], pitch: pitch[i], elevation: 0.22, origin: ORIGIN }
  }));
}
function animatedSpine(pose, k, stage) {
  const [SPINE_X, SPINE_Y, SPINE_R] = SPINES[stage];
  const y = new Float64Array(SAMPLES);
  const z = new Float64Array(SAMPLES);
  for (let i = 0; i < SAMPLES; i++) {
    const tail = TAIL_WEIGHT[i];
    y[i] = SPINE_Y[i] + tail * 5 * k * Math.sin(pose.swim - 4.2 * SPINE_U[i]);
    z[i] = tail * 2 * k * Math.sin(pose.swim + 1 - 4.2 * SPINE_U[i]);
  }
  return { x: SPINE_X, y, z, radius: SPINE_R };
}
var TUBE = { fill: C2.body, low: C2.bodyLo, high: C2.bodyHi, belly: C2.belly, bellyLow: C2.bellyLo };
function drawBody(canvas, pose, spine, k) {
  const fin = canvas.mask();
  for (let i = 0; i < SAMPLES; i++) {
    const u = SPINE_U[i];
    if (u < 0.34) continue;
    const [sx, sy] = project(pose.view, spine.x[i], spine.y[i], spine.z[i]);
    const taper = 1 - 0.7 * clamp((u - 0.85) / 0.15, 0, 1) ** 2;
    fin.addDisc(sx, sy, spine.radius[i] + (1 + 3.6 * clamp((u - 0.34) / 0.25, 0, 1)) * taper * k);
  }
  const body = tubeMask(canvas, pose.view, spine, () => true);
  canvas.fill(canvas.mask().add(fin).add(body).grown(), C2.line);
  canvas.fill(fin, C2.fin);
  drawTube(canvas, pose.view, spine, TUBE, () => true, (i) => SPINE_U[i] < 0.6);
}
function drawGills(canvas, pose, side, root, k) {
  const stalks = canvas.mask();
  const branches = canvas.mask();
  GILLS.forEach(([angle, fullLength], g) => {
    const length = fullLength * k;
    const steps = 14;
    let previous;
    for (let n = 0; n <= steps; n++) {
      const s = n / steps;
      const wave = 1.6 * k * s * Math.sin(pose.gill + 2.2 * g - 2.5 * s + side);
      const point = project(
        pose.view,
        root[0] - k - s * length * Math.cos(angle) * 0.9,
        root[1] + 5 * k + s * length * Math.sin(angle) + wave,
        side * (5 * k + s * length * 0.6)
      );
      if (previous) stalks.addLine([previous, point]);
      previous = point;
      if (n % 3 === 2) {
        const [x, y] = [round(point[0]), round(point[1])];
        if (Math.abs(Math.sin(angle)) > 0.7) branches.addPixel(x - 1, y).addPixel(x + 1, y);
        else branches.addPixel(x, y - 1).addPixel(x, y + 1);
      }
    }
  });
  canvas.fill(branches, C2.gillHi);
  canvas.fill(stalks, C2.gill);
}
function drawHead(canvas, pose, joint) {
  const cosYaw = Math.cos(pose.view.yaw);
  let art;
  let anchorX;
  let anchorY;
  if (Math.abs(cosYaw) > 0.5) {
    [anchorX, anchorY] = HEAD_SIDE_ANCHOR;
    if (cosYaw < 0) {
      art = pose.blink ? HEADS.blinkLeft : HEADS.sideLeft;
      anchorX = art.width - 1 - anchorX;
    } else {
      art = pose.blink ? HEADS.blink : HEADS.side;
    }
  } else {
    art = HEADS.front;
    [anchorX, anchorY] = HEAD_FRONT_ANCHOR;
  }
  const [hx, hy] = project(pose.view, joint[0], joint[1], 0);
  canvas.stampArt(art, round(hx) - anchorX, round(hy) - anchorY, C2.line);
}
function renderSprite(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const canvas = new Canvas(LOCAL, LOCAL);
  const spine = animatedSpine(pose, k, traits.stage);
  const cosYaw = Math.cos(pose.view.yaw);
  const sinYaw = Math.sin(pose.view.yaw);
  const joint = [spine.x[0], spine.y[0]];
  const paddle = Math.sin(pose.swim * 0.5);
  const parts = [];
  const speckles = () => {
    const spots = canvas.mask();
    for (const u of SPECKLES) {
      const i = Math.trunc(u * (SAMPLES - 1));
      const [sx, sy] = project(pose.view, spine.x[i], spine.y[i] + spine.radius[i] * 0.45, spine.z[i]);
      spots.addDisc(sx, sy, 0.8);
    }
    canvas.fill(spots, C2.bodyLo);
  };
  parts.push([
    0,
    () => {
      drawBody(canvas, pose, spine, k);
      speckles();
      drawBands(
        canvas,
        pose.view,
        spine,
        bandPositions(BANDS_FROM, BAND_GAP, k, traits.marks),
        tubeMask(canvas, pose.view, spine, () => true),
        C2.gill
      );
    }
  ]);
  for (const side of [1, -1]) {
    const z = side * LIMB_OFFSET * k;
    const near = side * cosYaw > 0;
    const limb = { fill: near ? C2.body : C2.bodyLo, claw: C2.toe, line: C2.line };
    const beat = side * paddle * 2;
    const arm = [
      [8, -4],
      [10 + beat * 0.5, -7],
      [12 + beat, -8.5]
    ].map(([x, y]) => [x * k, y * k]);
    const leg = [
      [-6, -3.5],
      [-8 - beat * 0.5, -6.5],
      [-10 - beat, -8.5]
    ].map(([x, y]) => [x * k, y * k]);
    parts.push([8 * sinYaw + z * cosYaw, () => drawLimb(canvas, pose.view, arm, z, 2 * k, 1.1 * k, limb)]);
    parts.push([-6 * sinYaw + z * cosYaw, () => drawLimb(canvas, pose.view, leg, z, 2.3 * k, 1.2 * k, limb)]);
    parts.push([side * cosYaw * 16 + sinYaw * 13, () => drawGills(canvas, pose, side, joint, k)]);
  }
  parts.push([12, () => drawHead(canvas, pose, joint)]);
  parts.sort((a, b) => a[0] - b[0]);
  for (const [, draw15] of parts) draw15();
  canvas.strengthenEdges([[C2.line, C2.rim]]);
  return canvas;
}
function spriteOffset(pose, k) {
  const glide = 1.2 * k * Math.sin(pose.swim * 0.5);
  return [round(pose.x) - ORIGIN, round(pose.y + glide) - ORIGIN];
}
var prepare = perTraits((traits) => {
  const k = STAGE_SCALE[traits.stage];
  const poses = buildPoses(traits);
  const bubbles2 = makeSparks(
    BUBBLES,
    FRAMES2,
    (birth) => {
      const pose = poses[birth];
      const [ox, oy] = spriteOffset(pose, k);
      const [hx, hy] = project(pose.view, 30 * k, 2 * k, 0);
      return [hx + ox, hy + oy];
    },
    { life: [22, 44], vx: [-0.12, 0.12], vy: [-0.55, -0.3] }
  );
  return { poses, bubbles: bubbles2 };
});
function draw2(index, traits) {
  const { poses, bubbles: bubbles2 } = prepare(traits);
  const frame = new Canvas(WIDTH2, HEIGHT2);
  forEachSpark(bubbles2, index, FRAMES2, (x, y, age) => {
    const inFrame = (px, py) => px >= MARGIN2 && px < WIDTH2 - MARGIN2 && py >= MARGIN2 && py < HEIGHT2 - MARGIN2;
    const dots = age < 0.45 ? [[x, y]] : [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1]
    ];
    for (const [px, py] of dots) {
      if (inFrame(px, py)) frame.pixels[py * WIDTH2 + px] = C2.bubble;
    }
  });
  const pose = poses[index];
  const [ox, oy] = spriteOffset(pose, STAGE_SCALE[traits.stage]);
  renderSprite(pose, traits).stampOnto(frame, ox, oy, MARGIN2);
  return frame.pixels;
}
var axolotl = defineCritter({
  id: "axolotl",
  name: "Axolotl",
  blurb: "Swims around smiling, with feathery gills and a trail of bubbles.",
  alt: "Animated pixel art of a smiling axolotl with feathery gills, swimming around the frame and blowing bubbles",
  width: WIDTH2,
  height: HEIGHT2,
  frames: FRAMES2,
  delayMs: 60,
  poster: 30,
  colourNames: COLOUR_NAMES2,
  bodyColour: "body",
  accentColours: ["gill", "gillHi", "bubble"],
  fixedColours: ["eye", "white", "blush"],
  edgeColours: ["rim", "gill", "gillHi", "bubble"],
  colourways: [
    {
      id: "blossom",
      name: "Blossom",
      colours: {
        rim: "#c0507e",
        line: "#6e2348",
        body: "#ffa8c6",
        bodyHi: "#ffd0e0",
        bodyLo: "#ec7ea6",
        belly: "#fff0f4",
        bellyLo: "#ffd3e0",
        fin: "#ffc7da",
        gill: "#e0407f",
        gillHi: "#ff7fb0",
        blush: "#ff7fa8",
        eye: "#2a1020",
        white: "#ffffff",
        toe: "#fff0f4",
        bubble: "#4fa8e0"
      }
    },
    {
      id: "gold",
      name: "Gold",
      colours: {
        rim: "#b57a12",
        line: "#6b4408",
        body: "#ffd35c",
        bodyHi: "#ffe89a",
        bodyLo: "#eeb02f",
        belly: "#fff8dc",
        bellyLo: "#ffe9a8",
        fin: "#ffe48a",
        gill: "#e8691f",
        gillHi: "#ff9a4d",
        blush: "#ff9d5c",
        eye: "#2c1a06",
        white: "#ffffff",
        toe: "#fff8dc",
        bubble: "#3f9fd8"
      }
    },
    {
      id: "dusk",
      name: "Dusk",
      colours: {
        rim: "#7a68c4",
        line: "#2c2358",
        body: "#6c5bb0",
        bodyHi: "#9484d6",
        bodyLo: "#51428f",
        belly: "#c9bff0",
        bellyLo: "#a699de",
        fin: "#8d7dd0",
        gill: "#d65ca8",
        gillHi: "#f28ccb",
        blush: "#b86bc4",
        eye: "#100a24",
        white: "#ffffff",
        toe: "#c9bff0",
        bubble: "#4fa8e0"
      }
    }
  ],
  draw: draw2
});

// src/critters/bat.ts
var WIDTH3 = 180;
var HEIGHT3 = 120;
var FRAMES3 = 200;
var MARGIN3 = 2;
var FLAPS = 24;
var SWINGS = 5;
var LOCAL2 = 120;
var ORIGIN2 = LOCAL2 / 2;
var FEET = 14;
var PIN = [78, 100];
var UNPIN = [172, 190];
var TWIG = [86, 100];
var UNTWIG = [174, 186];
var FOLD = [92, 108];
var UNFOLD = [158, 172];
var FLIP = [102, 116];
var UNFLIP = [150, 164];
var SWING_IN = [110, 120];
var SWING_OUT = [144, 154];
var SWING_FROM = 112;
var HANG_MID = 134;
var WAYPOINTS2 = [
  [52, 52],
  [76, 40],
  [104, 50],
  [128, 40],
  [132, 62],
  [108, 66],
  [88, 54],
  [66, 68],
  [50, 64]
];
var MARKS = [
  [],
  [[0, -7.5]],
  [
    [-3.5, -7],
    [3.5, -7]
  ],
  [
    [-5.5, -6.5],
    [0, -8],
    [5.5, -6.5]
  ]
];
var FACE = [
  { gap: 3, rx: 1.4, ry: 1.7, y: -1.2, nose: 3 },
  { gap: 4, rx: 1.6, ry: 2, y: -1.8, nose: 3.8 },
  { gap: 4, rx: 1.8, ry: 2.3, y: -2.2, nose: 4.1 },
  { gap: 5, rx: 1.8, ry: 2.4, y: -2.5, nose: 4.3 }
];
var COLOUR_NAMES3 = [
  "rim",
  // silhouette edge: must read on light and dark pages
  "line",
  "body",
  "bodyHi",
  "bodyLo",
  "belly",
  "earIn",
  "wing",
  "wingLo",
  "eye",
  "white",
  "blush",
  "nose",
  "perch",
  "mark"
];
var C3 = colourIndexes(COLOUR_NAMES3);
function step([from, to], i) {
  const t = clamp((i - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}
function buildPoses2({ mood, stage }) {
  const k = STAGE_SCALE[stage];
  const path = roam(WAYPOINTS2, mood, FRAMES3);
  const look = smooth(path.vx.map((v) => clamp(v * 2.4, -3 * k, 3 * k)), 13);
  const blinks = blinkFrames(mood, [24, 58, 170], FRAMES3);
  const flaps = cyclesFor(mood, FLAPS);
  const swings = cyclesFor(mood, SWINGS);
  const breaths = cyclesFor(mood, 9);
  const swingLength = SWING_OUT[1] - SWING_FROM;
  return Array.from({ length: FRAMES3 }, (_, i) => {
    const pin = step(PIN, i) - step(UNPIN, i);
    const fold = step(FOLD, i) - step(UNFOLD, i);
    const hang = step(FLIP, i) - step(UNFLIP, i);
    const twig = step(TWIG, i) - step(UNTWIG, i);
    const swingSize = step(SWING_IN, i) - step(SWING_OUT, i);
    const beat = TAU * flaps * i / FRAMES3;
    const stay = Math.min(1, Math.max(pin, 0));
    return {
      x: path.x[i] + (path.x[HANG_MID] - path.x[i]) * stay,
      y: path.y[i] + (path.y[HANG_MID] - path.y[i]) * stay + (1 - stay) * 1.6 * k * Math.sin(beat + 0.6) - 8 * k * hang + // It breathes while it hangs.
      1.1 * k * hang * Math.sin(TAU * breaths * i / FRAMES3),
      look: look[i] * (1 - stay),
      flap: (0.62 * Math.sin(beat) + 0.12) * (1 - fold),
      lag: 0.5 * Math.sin(beat - 1.15) * (1 - fold),
      fold,
      hang,
      swing: 0.32 * swingSize * Math.sin(TAU * swings * (i - SWING_FROM) / swingLength) + 0.06 * swingSize * Math.sin(TAU * (swings + 1) * (i - SWING_FROM) / swingLength + 1),
      twig,
      blink: blinks.has(i)
    };
  });
}
function makePlace(pose, k) {
  const pivot = FEET * k;
  const squash2 = Math.cos(Math.PI * pose.hang);
  const cos = Math.cos(pose.swing);
  const sin = Math.sin(pose.swing);
  return (x, y, dx = 0, dy = 0) => {
    const down = (y * k + dy - pivot) * squash2;
    const across = x * k + dx;
    return [ORIGIN2 + across * cos - down * sin, ORIGIN2 + pivot + across * sin + down * cos];
  };
}
function polygon(mask, points) {
  mask.addPolygon(points.map(([x, y]) => [Math.round(x), Math.round(y)]));
}
function ellipse(place2, cx, cy, rx, ry) {
  return Array.from({ length: 32 }, (_, i) => place2(cx + rx * Math.cos(TAU * i / 32), cy + ry * Math.sin(TAU * i / 32)));
}
var SHOULDER = [9, -2];
var WRIST = [24, -15];
var SPREAD = [
  SHOULDER,
  WRIST,
  [37, -8],
  // tips
  [32, -2],
  [33, 4],
  [27, 4],
  [24, 10],
  [17, 7],
  [11, 9]
];
var TIPS = [2, 4, 6];
var WRAPPED = [
  [12.5, 6],
  [-1.5, 6.5],
  [-1.5, 15],
  [1.5, 12.5],
  [4.5, 15.5],
  [7.5, 13],
  [10.5, 15],
  [12.5, 12],
  [13.5, 9.5]
];
function wingPoints(pose) {
  const [sx, sy] = SHOULDER;
  const turn = (p, about, angle) => {
    const dx = p[0] - about[0];
    const dy = p[1] - about[1];
    return [
      about[0] + dx * Math.cos(angle) + dy * Math.sin(angle),
      about[1] - dx * Math.sin(angle) + dy * Math.cos(angle)
    ];
  };
  const shoulder = [sx, sy];
  const wrist = turn(WRIST, shoulder, pose.flap);
  const spread = SPREAD.map((p, i) => {
    if (i === 0) return p;
    if (i === 1) return wrist;
    return turn(turn(p, shoulder, pose.flap), wrist, pose.lag);
  });
  return spread.map(([x, y], i) => {
    const [wx, wy] = WRAPPED[i];
    return [x + (wx - x) * pose.fold, y + (wy - y) * pose.fold];
  });
}
function drawTwig(canvas, pose, k) {
  if (pose.twig <= 0.02) return;
  const row = ORIGIN2 + round(FEET * k);
  const half = round(20 * k * pose.twig);
  const twig = canvas.mask();
  for (let y = row - 1; y <= row + 1; y++) for (let x = ORIGIN2 - half; x <= ORIGIN2 + half; x++) twig.addPixel(x, y);
  canvas.sticker(twig, C3.perch, C3.line);
  canvas.fill(twig.minus(twig.moved(0, -1)), C3.line);
}
function drawBody2(canvas, place2) {
  const body = canvas.mask();
  polygon(body, ellipse(place2, 0, 0, 13, 11.5));
  const ears = canvas.mask();
  const earsInside = canvas.mask();
  for (const side of [-1, 1]) {
    polygon(ears, [place2(side * 3.5, -8), place2(side * 6.5, -24), place2(side * 13, -8.5)]);
    polygon(earsInside, [place2(side * 6, -10.5), place2(side * 7.4, -19.5), place2(side * 10.6, -10)]);
    polygon(ears, [place2(side * 11, 2), place2(side * 16.5, 5.5), place2(side * 11, 8)]);
  }
  const feet = canvas.mask();
  for (const side of [-1, 1]) {
    polygon(feet, [place2(side * 4.5 - 1.5, 10), place2(side * 4.5 + 1.5, 10), place2(side * 4.5 + 1.5, FEET), place2(side * 4.5 - 1.5, FEET)]);
  }
  canvas.sticker(feet, C3.bodyLo, C3.line);
  const shape = canvas.mask().add(body).add(ears);
  canvas.sticker(shape, C3.body, C3.line);
  canvas.fill(shape.minus(shape.moved(-2, -2)), C3.bodyLo);
  canvas.fill(shape.minus(shape.moved(1, 2)), C3.bodyHi);
  canvas.fill(earsInside.and(ears), C3.earIn);
  const muzzle = canvas.mask();
  polygon(muzzle, ellipse(place2, 0, 4, 6.5, 4.4));
  canvas.fill(muzzle.and(body), C3.belly);
  return body;
}
function drawWings(canvas, pose, place2) {
  const right = wingPoints(pose);
  for (const side of [-1, 1]) {
    const points = right.map(([x, y]) => place2(side * x, y));
    const wing = canvas.mask();
    polygon(wing, points);
    canvas.sticker(wing, C3.wing, C3.line);
    const bones = canvas.mask();
    const wrist = points[1];
    for (const tip of TIPS) {
      const [tx, ty] = points[tip];
      bones.addLine([
        [Math.round(wrist[0]), Math.round(wrist[1])],
        [Math.round(tx), Math.round(ty)]
      ]);
    }
    canvas.fill(bones.and(wing), C3.wingLo);
  }
}
function drawFace(canvas, pose, place2, body, stage) {
  const k = STAGE_SCALE[stage];
  const look = round(pose.look);
  const { gap, rx, ry, y, nose: noseDrop } = FACE[stage];
  const eyes = canvas.mask();
  const glints = canvas.mask();
  for (const side of [-1, 1]) {
    const cx = (side * gap + look) / k;
    const cy = y / k;
    if (pose.blink) {
      const [bx, by] = place2(cx, cy);
      eyes.addPixel(round(bx) - 1, round(by)).addPixel(round(bx), round(by)).addPixel(round(bx) + 1, round(by));
      continue;
    }
    polygon(
      eyes,
      Array.from({ length: 16 }, (_, i) => place2(cx, cy, rx * Math.cos(TAU * i / 16), ry * Math.sin(TAU * i / 16)))
    );
    const [gx, gy] = place2(cx, cy, -rx / 2, -ry / 2);
    glints.addPixel(round(gx), round(gy));
  }
  canvas.fill(eyes, C3.eye);
  canvas.fill(glints, C3.white);
  const [nx, ny] = place2(look / k, (y + noseDrop) / k);
  const column = round(nx);
  const row = round(ny);
  const down = Math.cos(Math.PI * pose.hang) < 0 ? -1 : 1;
  const blush = canvas.mask();
  for (const side of [-1, 1]) {
    const [bx, by] = place2((side * (gap + 3.5) + look) / k, (y + noseDrop - 1) / k);
    for (let x = -1; x <= 1; x++) blush.addPixel(round(bx) + x, round(by));
  }
  canvas.fill(blush.and(body), C3.blush);
  const nose = canvas.mask();
  for (let x = stage < 2 ? 0 : -1; x <= (stage < 2 ? 0 : 1); x++) nose.addPixel(column + x, row);
  canvas.fill(nose, C3.nose);
  const mouth = canvas.mask();
  const fangs = canvas.mask();
  if (stage < 2) {
    for (let x = -1; x <= 1; x++) mouth.addPixel(column + x, row + 2 * down);
  } else {
    for (let x = -2; x <= 2; x++) mouth.addPixel(column + x, row + 2 * down);
    for (let x = -1; x <= 1; x++) mouth.addPixel(column + x, row + 3 * down);
    fangs.addPixel(column - 1, row + 2 * down).addPixel(column + 1, row + 2 * down);
  }
  canvas.fill(mouth.and(body), C3.line);
  canvas.fill(fangs.and(body), C3.white);
}
function drawMarks(canvas, pose, place2, marks, big) {
  const spots = canvas.mask();
  for (const [dx, dy] of MARKS[marks]) {
    const [px, py] = place2(dx, dy, round(pose.look / 2));
    const x = round(px);
    const y = round(py);
    spots.addPixel(x, y);
    if (big) spots.addPixel(x - 1, y).addPixel(x + 1, y).addPixel(x, y - 1).addPixel(x, y + 1);
  }
  canvas.fill(spots, C3.mark);
}
function renderSprite2(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const canvas = new Canvas(LOCAL2, LOCAL2);
  const place2 = makePlace(pose, k);
  drawTwig(canvas, pose, k);
  const body = drawBody2(canvas, place2);
  drawWings(canvas, pose, place2);
  drawMarks(canvas, pose, place2, traits.marks, traits.stage >= 2);
  drawFace(canvas, pose, place2, body, traits.stage);
  canvas.strengthenEdges([[C3.line, C3.rim]]);
  return canvas;
}
var prepare2 = perTraits((traits) => buildPoses2(traits));
function draw3(index, traits) {
  const pose = prepare2(traits)[index];
  const frame = new Canvas(WIDTH3, HEIGHT3);
  renderSprite2(pose, traits).stampOnto(frame, round(pose.x) - ORIGIN2, round(pose.y) - ORIGIN2, MARGIN3);
  return frame.pixels;
}
var bat = defineCritter({
  id: "bat",
  name: "Bat",
  blurb: "Flaps about, and once a loop wraps up in its wings and hangs upside down from a twig.",
  alt: "Animated pixel art of a cute bat flapping around the frame, then landing on a twig, wrapping itself in its wings and swinging upside down",
  width: WIDTH3,
  height: HEIGHT3,
  frames: FRAMES3,
  delayMs: 60,
  poster: 12,
  colourNames: COLOUR_NAMES3,
  bodyColour: "body",
  accentColours: ["wing", "wingLo", "mark"],
  fixedColours: ["eye", "white", "blush", "earIn", "nose", "perch"],
  edgeColours: ["rim"],
  colourways: [
    {
      id: "dusk",
      name: "Dusk",
      colours: {
        rim: "#7e6bc4",
        line: "#2d2054",
        body: "#6b55a8",
        bodyHi: "#8b75c8",
        bodyLo: "#4f3d86",
        belly: "#d9cdf5",
        earIn: "#f2a6c6",
        wing: "#4a3a8c",
        wingLo: "#2f2362",
        eye: "#150d33",
        white: "#ffffff",
        blush: "#f58fb4",
        nose: "#e8749f",
        perch: "#8a6a4a",
        mark: "#ffd866"
      }
    },
    {
      id: "cocoa",
      name: "Cocoa",
      colours: {
        rim: "#a8693f",
        line: "#4a2a18",
        body: "#a8693f",
        bodyHi: "#c68a5c",
        bodyLo: "#85502f",
        belly: "#f6dcbd",
        earIn: "#f2a6a0",
        wing: "#d99a62",
        wingLo: "#8a5230",
        eye: "#2a140a",
        white: "#ffffff",
        blush: "#f58f84",
        nose: "#c9505a",
        perch: "#8a6a4a",
        mark: "#ffe08a"
      }
    },
    {
      id: "mist",
      name: "Mist",
      colours: {
        rim: "#5f7f9e",
        line: "#26384d",
        body: "#8aa3bd",
        bodyHi: "#aac0d6",
        bodyLo: "#6a86a4",
        belly: "#eaf2f9",
        earIn: "#f4b3c8",
        wing: "#6d88a8",
        wingLo: "#3f5873",
        eye: "#14212f",
        white: "#ffffff",
        blush: "#f79cb5",
        nose: "#e8749f",
        perch: "#8a6a4a",
        mark: "#fff0a8"
      }
    }
  ],
  draw: draw3
});

// src/critters/kanto.ts
var WIDTH4 = 180;
var HEIGHT4 = 120;
var FRAMES4 = 200;
var MARGIN4 = 2;
var GROUND = 110;
var SHARED_COLOURS = ["rim", "line", "eye", "white", "energy", "mark", "flash"];
function rowsOf(art) {
  return art.replace(/^\n+|\n+$/g, "").split("\n");
}
function buildSprite(form, keyIndex, line) {
  let width = 0;
  let height = 0;
  for (const layer of form.layers) {
    const rows = rowsOf(layer.art);
    width = Math.max(width, layer.x + Math.max(...rows.map((r) => r.length)) + 2);
    height = Math.max(height, layer.y + rows.length + 2);
  }
  const canvas = new Canvas(width, height);
  const eyes = [];
  for (const layer of form.layers) {
    const rows = rowsOf(layer.art);
    const shape = canvas.mask();
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && shape.addPixel(layer.x + x + 1, layer.y + y + 1)));
    canvas.fill(shape.grown(), line);
    rows.forEach(
      (row, y) => [...row].forEach((ch, x) => {
        if (ch === ".") return;
        const colour = keyIndex[ch];
        if (colour === void 0) throw new Error(`art uses unknown colour "${ch}"`);
        const at = (layer.y + y + 1) * width + layer.x + x + 1;
        canvas.pixels[at] = colour;
        if (ch === "E" || ch === "W") eyes.push(at);
      })
    );
  }
  const shut = canvas.pixels.slice();
  const eyeSet = new Set(eyes);
  for (const at of eyes) {
    let left = at - 1;
    while (eyeSet.has(left)) left--;
    shut[at] = canvas.pixels[left];
    if (!eyeSet.has(at + width)) shut[at] = line;
  }
  const flip = (pixels) => {
    const out = new Uint8Array(pixels.length);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) out[y * width + width - 1 - x] = pixels[y * width + x];
    return out;
  };
  const shift = ([x, y]) => [x + 1, y + 1];
  return {
    width,
    height,
    pixels: [
      [canvas.pixels, shut],
      [flip(canvas.pixels), flip(shut)]
    ],
    emitter: shift(form.emitter),
    marks: shift(form.marks),
    flame: form.flame && shift(form.flame),
    embers: form.embers && shift(form.embers),
    vines: form.vines && shift(form.vines)
  };
}
var WALK_RIGHT = 0;
var STOP = 0.3;
var MOVE_FROM = 0.33;
var MOVE_TO = 0.47;
var WALK_LEFT = 0.5;
var REST = 0.8;
var STEPS = 6;
var CHARGE_FROM = 0.83;
var THROW = 0.88;
var BALL_LIFE = 84;
var BALL_FADE = 24;
var BALL_RADIUS = 5;
var REST_MOVE_FROM = 0.82;
var REST_MOVE_TO = 0.98;
var START = 0.1;
var LAPS = { resting: 1, steady: 1, lively: 2 };
var smoothstep = (t) => t * t * (3 - 2 * t);
function buildPoses3(sprite, mood, restMove) {
  const laps = LAPS[mood];
  const reach = mood === "resting" ? 0 : Math.min(44, (WIDTH4 - sprite.width) / 2 - 16);
  const blinks = blinkFrames(mood, [24, 92, 158], FRAMES4);
  return Array.from({ length: FRAMES4 }, (_, i) => {
    const u = (i * laps / FRAMES4 + START) % 1;
    let along = -1;
    let facing = 1;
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
        facing = 1;
        if (u >= REST_MOVE_FROM && u < REST_MOVE_TO) {
          rest = (u - REST_MOVE_FROM) / (REST_MOVE_TO - REST_MOVE_FROM);
          lunge = rest < 0.5 ? 3 * Math.sin(Math.PI * Math.min(1, rest / 0.3)) : 0;
        }
      }
    }
    if (mood === "resting") facing = 1;
    return {
      x: WIDTH4 / 2 + along * reach + facing * round(lunge),
      top: GROUND - sprite.height + 1 - round(1.6 * bob),
      facing,
      blink: blinks.has(i),
      move,
      rest
    };
  });
}
var HOPS = 3;
var CROUCH = 0.3;
var LEAP_FROM = 0.32;
var LEAP_TO = 0.5;
var LEAP_AIR = 0.62;
var THROW_AT = 0.24;
function buildHops(sprite, mood) {
  const laps = LAPS[mood];
  const reach = mood === "resting" ? 0 : Math.min(46, (WIDTH4 - sprite.width) / 2 - 10);
  const hopHeight = 10 + sprite.height * 0.35;
  const leapHeight = mood === "resting" ? 14 : 30 + sprite.height * 0.5;
  const blinks = blinkFrames(mood, [24, 92, 158], FRAMES4);
  const arc = (t) => 4 * t * (1 - t);
  const hop = (t) => {
    const n = Math.min(HOPS - 1, Math.floor(t * HOPS));
    const air = clamp((t * HOPS - n - CROUCH) / (1 - CROUCH), 0, 1);
    return [(n + air) / HOPS, mood === "resting" ? 0 : hopHeight * arc(air)];
  };
  return Array.from({ length: FRAMES4 }, (_, i) => {
    const u = (i * laps / FRAMES4 + START) % 1;
    let along = -1;
    let facing = 1;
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
      x: WIDTH4 / 2 + along * reach,
      top: GROUND - sprite.height + 1 - round(height),
      facing,
      blink: blinks.has(i),
      move,
      rest,
      air: height > 2
    };
  });
}
function place(sprite, pose, [x, y]) {
  const left = round(pose.x - sprite.width / 2);
  const px = pose.facing === 1 ? x : sprite.width - 1 - x;
  return [left + px, pose.top + y];
}
function dot(canvas, x, y, colour) {
  const px = round(x);
  const py = round(y);
  if (px >= MARGIN4 && px < WIDTH4 - MARGIN4 && py >= MARGIN4 && py < HEIGHT4 - MARGIN4) canvas.pixels[py * WIDTH4 + px] = colour;
}
function drawAmbient(canvas, effect, sprite, pose, index, C15) {
  const [ex, ey] = place(sprite, pose, sprite.embers ?? sprite.emitter);
  if (effect === "electric") {
    const spots = [
      [-2, -2],
      [2, -1],
      [-1, 2],
      [2, 2],
      [0, -3]
    ];
    const [dx, dy] = spots[index % spots.length];
    dot(canvas, ex + dx * pose.facing, ey + dy, C15.energy);
    dot(canvas, ex + (dx + Math.sign(dx || 1)) * pose.facing, ey + dy, C15.energy);
    return;
  }
  if (effect === "fire" && !sprite.embers) return;
  const every = 5;
  const life = 20;
  for (let age = index % every; age < life; age += every) {
    const n = Math.floor((index - age + FRAMES4) % FRAMES4 / every);
    const sway = Math.sin(age / 3 + n) * (effect === "grass" ? 2 : 1);
    const side = n * 7 % 5 - 2;
    const x = ex + side + sway;
    const y = ey - 2 - age;
    dot(canvas, x, y, C15.energy);
    if (effect === "grass" && age < 12) dot(canvas, x + 1, y, C15.energy);
  }
}
function drawFlame(canvas, sprite, pose, index, big, C15) {
  if (!sprite.flame) return;
  const [fx, fy] = place(sprite, pose, sprite.flame);
  const flicker = [0, 1, 0.4, 1.4][index % 4];
  const lean = [0, 1, -1, 0][index % 4] * pose.facing;
  const r = 2 + big;
  const outer = canvas.mask().addDisc(fx, fy - r, r);
  outer.addPolygon([
    [fx - r + 1, fy - r],
    [fx + r, fy - r],
    [fx + lean + 0.5, fy - 2 * r - 2 - flicker - big]
  ]);
  canvas.sticker(outer, C15.flame, C15.line);
  canvas.fill(canvas.mask().addDisc(fx, fy - r + 1, Math.max(1, r - 1.4)), C15.flameHi);
}
function inside(mask) {
  return mask.minus(mask.grown().minus(mask).grown());
}
function drawPins(canvas, sprite, pose, C15) {
  const [ex, ey] = place(sprite, pose, sprite.emitter);
  const f = pose.facing;
  for (let n = 0; n < 5; n++) {
    const age = (pose.move - n * 0.09) / 0.6;
    if (age <= 0) continue;
    const t = Math.min(1, age);
    const far = 20 + n * 7 + sprite.width * 0.4;
    const at = (s) => [ex + f * far * s, ey + (GROUND - 3 - ey) * s - 44 * s * (1 - s)];
    const [x, y] = at(t);
    const [bx, by] = at(Math.max(0, t - 0.05));
    const long = Math.hypot(x - bx, y - by) || 1;
    const pin = canvas.mask().addLine([[x - (x - bx) / long * 5, y - (y - by) / long * 5], [x, y]]);
    glowLine(canvas, clip(pin), C15);
  }
}
function drawShield(canvas, sprite, pose, C15) {
  const t = pose.move;
  const open = Math.min(1, t / 0.25, (1 - t) / 0.2);
  if (open <= 0) return;
  const x = pose.x + pose.facing * (sprite.width / 2 + 2);
  const y = pose.top + sprite.height * 0.52;
  const r = 15 * open;
  const ring = (inner, outer, points) => Array.from({ length: points * 2 }, (_, n) => {
    const reach = n % 2 === 0 ? outer : inner;
    const angle = Math.PI * n / points;
    return [x + Math.cos(angle) * reach * 0.6, y + Math.sin(angle) * reach];
  });
  const spikes = clip(canvas.mask().addPolygon(ring(r, r + (Math.floor(t * 12) % 2 === 0 ? 7 : 5) * open, 6)));
  const frame = spikes.minus(canvas.mask().addPolygon(ring(r * 0.62, r * 0.62, 6)));
  canvas.fill(frame, C15.energy);
  canvas.fill(inside(frame).and(canvas.mask().addPolygon(ring(r * 0.95, r * 0.95, 6))), C15.flash);
}
function drawMystical(canvas, sprite, pose, C15) {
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
    const turn = f * t * 14 + TAU * n / 6;
    for (const [back, scale] of [[0.62, 0.35], [0.34, 0.65], [0, 1]]) {
      const angle = turn - f * back;
      const px = x + Math.cos(angle) * reach * 0.75;
      const py = y + Math.sin(angle) * reach;
      fire.addDisc(px, py, size * scale);
      if (scale === 1) heads.addDisc(px, py, size);
    }
  }
  const drawn = clip(fire);
  canvas.fill(drawn, C15.energy);
  canvas.fill(inside(drawn).and(heads), C15.flameHi);
}
function drawMove(canvas, effect, kind, sprite, pose, C15) {
  if (pose.move < 0) return;
  if (kind === "pins") return drawPins(canvas, sprite, pose, C15);
  if (kind === "shield") return drawShield(canvas, sprite, pose, C15);
  if (kind === "mystical") return drawMystical(canvas, sprite, pose, C15);
  const t = pose.move;
  const [ex, ey] = place(sprite, pose, sprite.emitter);
  const f = pose.facing;
  if (effect === "electric") {
    const zig = Math.floor(t * 20) % 2 === 0 ? 1 : -1;
    const bolt = canvas.mask();
    const bottom = pose.top - 2;
    const points = [];
    for (let y = MARGIN4 + 1, n = 0; y < bottom; y += 9, n++) points.push([pose.x + (n % 2 === 0 ? 5 : -5) * zig, y]);
    points.push([pose.x, bottom]);
    bolt.addLine(points);
    canvas.fill(bolt.grown(), C15.energy);
    canvas.fill(bolt, C15.flash);
    return;
  }
  const span = 22;
  const shots = round(t * span);
  for (let s = Math.max(0, shots - 10); s <= shots; s++) {
    const age = shots - s;
    const x = ex + f * (2 + age * 2.4);
    if (effect === "fire") {
      const y = ey + Math.sin(s * 1.7) * 1.5 - age * 0.3;
      dot(canvas, x, y, C15.energy);
      dot(canvas, x + f, y, C15.energy);
      if (age < 6) dot(canvas, x, y - 1, C15.energy);
    } else if (effect === "water") {
      const y = ey + age * age * 0.04;
      dot(canvas, x, y, C15.energy);
      dot(canvas, x + f, y, C15.energy);
      if (age % 3 === 0) dot(canvas, x, y - 1, C15.energy);
    } else {
      const y = ey - 2 + Math.sin(s * 2.3) * 3 - age * 0.6;
      dot(canvas, x, y, C15.energy);
      dot(canvas, x + 1, y, C15.energy);
      dot(canvas, x, y + 1, C15.energy);
    }
  }
}
function buildThrows(sprites, poses) {
  const throws = [];
  poses.forEach((pose, i) => {
    const before = poses[(i - 1 + FRAMES4) % FRAMES4];
    if (pose.move < THROW_AT || before.move >= THROW_AT && before.move <= pose.move) return;
    let length = 0;
    while (poses[(i + length) % FRAMES4].move >= THROW_AT) length++;
    const start = place(pose.air ? sprites.leap : sprites.ground, pose, (pose.air ? sprites.leap : sprites.ground).emitter);
    throws.push({ from: i, length, start, facing: pose.facing });
  });
  return throws;
}
function drawThrow(canvas, thrown, index, star, C15) {
  const age = (index - thrown.from + FRAMES4) % FRAMES4;
  if (age >= thrown.length) return;
  const t = age / thrown.length;
  const f = thrown.facing;
  const land = [thrown.start[0] + f * 84, GROUND - 6];
  const flight = clamp(t / 0.8, 0, 1);
  const x = thrown.start[0] + (land[0] - thrown.start[0]) * flight;
  const y = thrown.start[1] + (land[1] - thrown.start[1]) * flight ** 1.5;
  if (t >= 0.8) {
    const since = (t - 0.8) / 0.2;
    for (let n = 0; n < 9; n++) {
      const turn = Math.PI + Math.PI * n / 8;
      const far = 4 + since * 11;
      const dx = land[0] + Math.cos(turn) * far;
      const dy = GROUND - 1 + Math.sin(turn) * far * 0.9;
      dot(canvas, dx, dy, C15.energy);
      dot(canvas, dx, dy + 1, C15.energy);
    }
    return;
  }
  for (const back of [0.1, 0.17, 0.24]) {
    if (flight < back) continue;
    const at = flight - back;
    dot(canvas, thrown.start[0] + (land[0] - thrown.start[0]) * at, thrown.start[1] + (land[1] - thrown.start[1]) * at ** 1.5, C15.energy);
  }
  if (star) {
    const r2 = Math.min(9, 4 + age);
    const spin = age * 0.42 * f;
    const blade = (size) => {
      const mask = canvas.mask();
      const corners = [];
      for (let n = 0; n < 8; n++) {
        const reach = n % 2 === 0 ? size : size * 0.34;
        const turn = spin + TAU * n / 8;
        corners.push([x + Math.cos(turn) * reach, y + Math.sin(turn) * reach]);
      }
      return mask.addPolygon(corners);
    };
    const drawn = clip(blade(r2).grown());
    canvas.fill(drawn, C15.energy);
    canvas.fill(blade(r2 * 0.62).and(inside(drawn)), C15.flash);
    return;
  }
  const r = 2.5 + flight * 4.5;
  const ring = canvas.mask().addDisc(x, y, r);
  canvas.fill(clip(ring.minus(canvas.mask().addDisc(x, y, r - 1.6))), C15.energy);
  canvas.fill(clip(canvas.mask().addDisc(x, y, Math.max(0.5, r - 4))), C15.energy);
}
function drawMarks2(canvas, sprite, pose, marks, C15) {
  for (let n = 0; n < marks; n++) {
    const [x, y] = place(sprite, pose, [sprite.marks[0] + (n - (marks - 1) / 2) * 3, sprite.marks[1]]);
    dot(canvas, x, y, C15.mark);
    dot(canvas, x, y + 1, C15.mark);
  }
}
function buildBalls(sprite, poses, mood) {
  const laps = LAPS[mood];
  const floor = GROUND - BALL_RADIUS;
  const left = MARGIN4 + BALL_RADIUS + 1;
  const right = WIDTH4 - MARGIN4 - BALL_RADIUS - 2;
  const frameAt = (lap, u) => (round((lap + u - START + 1) * FRAMES4 / laps) + FRAMES4) % FRAMES4;
  return Array.from({ length: laps }, (_, lap) => {
    const charge = frameAt(lap, CHARGE_FROM);
    const thrown = frameAt(lap, THROW);
    const pose = poses[thrown];
    const [cx, cy] = place(sprite, pose, sprite.emitter);
    const at = [cx + pose.facing * 3, cy - 3];
    let [x, y] = at;
    let vx = pose.facing * 2.6;
    let vy = -3.4;
    const path = [];
    const hits = [];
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
        hits.push({ age: n + 1, at: [x < WIDTH4 / 2 ? left - BALL_RADIUS : right + BALL_RADIUS, y] });
      }
    }
    return { charge, thrown, at, path, hits };
  });
}
function drawBall(canvas, ball, index, C15) {
  const charging = (index - ball.charge + FRAMES4) % FRAMES4;
  const age = (index - ball.thrown + FRAMES4) % FRAMES4;
  let x;
  let y;
  let r = BALL_RADIUS;
  let fade = 0;
  if (age < BALL_LIFE) {
    [x, y] = ball.path[age];
    fade = Math.max(0, (age - (BALL_LIFE - BALL_FADE)) / BALL_FADE);
    r = BALL_RADIUS * (1 - 0.45 * fade);
    for (const back of [2, 4]) {
      if (age < back || fade > 0.5) continue;
      const [tx, ty] = ball.path[age - back];
      dot(canvas, tx, ty, C15.energy);
    }
  } else if (charging < (ball.thrown - ball.charge + FRAMES4) % FRAMES4) {
    [x, y] = ball.at;
    const total = (ball.thrown - ball.charge + FRAMES4) % FRAMES4;
    r = 1 + (BALL_RADIUS - 1) * (charging / total);
  } else {
    return;
  }
  for (const hit of ball.hits) {
    const since = age - hit.age;
    if (age >= BALL_LIFE || since < 0 || since > 4) continue;
    for (let n = 0; n < 6; n++) {
      const turn = Math.PI + Math.PI * n / 5 + (hit.at[1] < GROUND ? Math.PI / 2 : 0);
      const reach = 2 + since * 1.6;
      dot(canvas, hit.at[0] + Math.cos(turn) * reach, hit.at[1] - 1 + Math.sin(turn) * reach, C15.energy);
    }
  }
  const cx = round(x);
  const cy = round(y);
  const keep = (px, py) => fade === 0 || (px * 7 + py * 13 + index * 5) % 10 / 10 >= fade;
  const outer = canvas.mask().addDisc(cx, cy, r);
  const inner = canvas.mask().addDisc(cx, cy, Math.max(0, r - 1.5));
  const drawn = canvas.mask();
  for (let py = cy - 7; py <= cy + 7; py++) {
    for (let px = cx - 7; px <= cx + 7; px++) {
      if (px < MARGIN4 || px >= WIDTH4 - MARGIN4 || py < MARGIN4 || py >= HEIGHT4 - MARGIN4) continue;
      if (outer.bits[py * WIDTH4 + px] && keep(px, py)) drawn.addPixel(px, py);
    }
  }
  canvas.fill(drawn, C15.energy);
  if (fade < 0.6) {
    const edge = drawn.grown().minus(drawn);
    canvas.fill(inner.and(drawn).minus(edge.grown()), C15.flash);
  }
  if (fade < 0.8) {
    const turn = index * 2.4;
    for (const spin of [0, Math.PI]) {
      dot(canvas, cx + Math.cos(turn + spin) * (r + 2), cy + Math.sin(turn + spin) * (r + 2), C15.energy);
    }
  }
}
function clip(mask) {
  for (let y = 0; y < HEIGHT4; y++) {
    for (let x = 0; x < WIDTH4; x++) {
      if (x < MARGIN4 || y < MARGIN4 || x >= WIDTH4 - MARGIN4 || y >= HEIGHT4 - MARGIN4) mask.bits[y * WIDTH4 + x] = 0;
    }
  }
  return mask;
}
function fadeOut(mask, fade, index) {
  if (fade <= 0) return mask;
  for (let i = 0; i < mask.bits.length; i++) {
    if (mask.bits[i] && (i % WIDTH4 * 7 + Math.floor(i / WIDTH4) * 13 + index * 5) % 10 / 10 < fade) mask.bits[i] = 0;
  }
  return mask;
}
function glowLine(canvas, line, C15) {
  canvas.fill(line.grown(), C15.energy);
  canvas.fill(line, C15.flash);
}
function drawRestMove(canvas, effect, sprite, pose, index, C15) {
  if (pose.rest < 0 || effect === "electric") return;
  const t = pose.rest;
  const f = pose.facing;
  const size = sprite.height / 26;
  const [ex, ey] = place(sprite, pose, sprite.emitter);
  if (effect === "fire") {
    const front = round(pose.x + f * (sprite.width / 2 + 4));
    const mid = ey + round(4 * size);
    const reach = round(7 * size);
    const fade = clamp((t - 0.6) / 0.4, 0, 1);
    for (let n = 0; n < 3; n++) {
      const drawn = clamp((t - n * 0.1) / 0.18, 0, 1);
      if (drawn <= 0) continue;
      const x0 = front + f * (n * 4 - 2);
      const top = [x0 - f * 3, mid - reach];
      const end = [x0 + f * (-3 + 6 * drawn), mid - reach + 2 * reach * drawn];
      const claw = clip(canvas.mask().addLine([top, end]));
      if (fade > 0) {
        const rim = fadeOut(claw.grown(), fade, index);
        canvas.fill(rim, C15.energy);
      } else {
        glowLine(canvas, claw, C15);
      }
    }
    return;
  }
  if (effect === "water") {
    const bubbles2 = 4;
    for (let n = 0; n < bubbles2; n++) {
      const born = n * 0.12;
      const pops = 0.62 + n * 0.1;
      if (t < born || t > pops + 0.08) continue;
      const age = (Math.min(t, pops) - born) * 34;
      const r = Math.min(1 + age * 0.6, 2.4 + size + n % 2);
      const x = ex + f * (4 + age * 1.5);
      const y = ey - 2 - age * 0.35 + Math.sin(age * 0.7 + n) * 1.4;
      if (t > pops) {
        const spread = r + 1 + (t - pops) * 40;
        for (let k = 0; k < 6; k++) {
          dot(canvas, x + Math.cos(TAU * k / 6) * spread, y + Math.sin(TAU * k / 6) * spread, C15.energy);
        }
        continue;
      }
      const ring = clip(canvas.mask().addDisc(x, y, r));
      const inside2 = canvas.mask().addDisc(x, y, r - 1);
      canvas.fill(ring.minus(inside2), C15.energy);
      dot(canvas, x - f * Math.max(0, r - 2), y - Math.max(0, r - 2), C15.energy);
    }
    return;
  }
  const root = sprite.vines ? place(sprite, pose, sprite.vines) : [ex - f * 2 * size, ey + 3 * size];
  const crack = 0.55;
  for (const [n, lag, spread] of [
    [0, 0, 0],
    [1, 0.06, 0.45]
  ]) {
    const u = clamp(t - lag, 0, 1);
    const grow = clamp(u / 0.2, 0, 1) * (u > 0.78 ? clamp((1 - u) / 0.22, 0, 1) : 1);
    if (grow <= 0) continue;
    const length = (24 + 6 * size) * grow * (n === 1 ? 0.8 : 1);
    const lash = smoothstep(clamp((u - 0.3) / (crack - 0.3), 0, 1));
    const angle = -1.9 + 2.1 * lash + spread * lash;
    const tip = [root[0] + f * Math.cos(angle) * length, root[1] + Math.sin(angle) * length];
    const bend = angle - 0.9 * (1 - lash) - 0.6;
    const control = [root[0] + f * Math.cos(bend) * length * 0.6, root[1] + Math.sin(bend) * length * 0.6];
    const points = [];
    for (let k = 0; k <= 12; k++) {
      const s = k / 12;
      points.push([
        (1 - s) * (1 - s) * root[0] + 2 * (1 - s) * s * control[0] + s * s * tip[0],
        (1 - s) * (1 - s) * root[1] + 2 * (1 - s) * s * control[1] + s * s * tip[1]
      ]);
    }
    const vine = canvas.mask().addLine(points);
    canvas.sticker(clip(vine.add(vine.moved(0, 1))), C15.energy, C15.line);
    if (n === 0 && u >= crack && u < crack + 0.16) {
      const since = (u - crack) / 0.16;
      const burst = canvas.mask();
      for (let k = 0; k < 8; k++) {
        const turn = TAU * k / 8;
        const inner = 2 + since * 3;
        burst.addLine([
          [tip[0] + Math.cos(turn) * inner, tip[1] + Math.sin(turn) * inner],
          [tip[0] + Math.cos(turn) * (inner + 2), tip[1] + Math.sin(turn) * (inner + 2)]
        ]);
      }
      canvas.fill(clip(burst), C15.energy);
    }
  }
}
function stampSprite(canvas, sprite, pose, pixels) {
  const left = round(pose.x - sprite.width / 2);
  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const colour = pixels[y * sprite.width + x];
      if (colour) canvas.pixels[(pose.top + y) * WIDTH4 + left + x] = colour;
    }
  }
}
function defineKanto(spec) {
  const C15 = colourIndexes(spec.colourNames);
  const keyIndex = { o: C15.line, E: C15.eye, W: C15.white };
  for (const [ch, name] of Object.entries(spec.key)) keyIndex[ch] = C15[name];
  const sprites = spec.stages.map((form) => buildSprite(form, keyIndex, C15.line));
  const leaps = spec.stages.map((form, i) => form.leap ? buildSprite(form.leap, keyIndex, C15.line) : sprites[i]);
  const hops = spec.gait === "hop";
  const hasFlame = spec.effect === "fire";
  const prepare14 = perTraits((traits) => {
    const sprite = sprites[traits.stage];
    const poses = hops ? buildHops(sprite, traits.mood) : buildPoses3(sprite, traits.mood, spec.effect !== "electric");
    return {
      poses,
      balls: spec.effect === "electric" ? buildBalls(sprite, poses, traits.mood) : [],
      throws: hops ? buildThrows({ ground: sprite, leap: leaps[traits.stage] }, poses) : []
    };
  });
  function draw15(index, traits) {
    const { poses, balls, throws } = prepare14(traits);
    const pose = poses[index];
    const sprite = (pose.air ? leaps : sprites)[traits.stage];
    const canvas = new Canvas(WIDTH4, HEIGHT4);
    stampSprite(canvas, sprite, pose, sprite.pixels[pose.facing === 1 ? 0 : 1][pose.blink ? 1 : 0]);
    drawMarks2(canvas, sprite, pose, traits.marks, C15);
    if (hasFlame) drawFlame(canvas, sprite, pose, index, traits.stage === 3 ? 1 : 0, C15);
    drawAmbient(canvas, spec.effect, sprite, pose, index, C15);
    if (hops) for (const thrown of throws) drawThrow(canvas, thrown, index, traits.stage === 3, C15);
    else drawMove(canvas, spec.effect, spec.moves?.[traits.stage] ?? "stream", sprite, pose, C15);
    for (const ball of balls) drawBall(canvas, ball, index, C15);
    drawRestMove(canvas, spec.effect, sprite, pose, index, C15);
    canvas.strengthenEdges([[C15.line, C15.rim]]);
    return canvas.pixels;
  }
  const critter = defineCritter({
    id: spec.id,
    name: spec.name,
    blurb: spec.blurb,
    alt: spec.alt,
    width: WIDTH4,
    height: HEIGHT4,
    frames: FRAMES4,
    delayMs: 60,
    poster: spec.poster,
    colourNames: spec.colourNames,
    bodyColour: "energy",
    accentColours: ["mark"],
    fixedColours: spec.colourNames.filter((name) => name !== "energy" && name !== "mark"),
    edgeColours: ["rim", "energy", "mark"],
    colourways: spec.colourways,
    draw: draw15
  });
  return {
    ...critter,
    formAt: (stage) => spec.stages[stage].name,
    evolution: (from, to) => defineEvolution(spec, sprites, from, to, C15)
  };
}
var EVOLVE_FRAMES = 120;
var FLASH_FROM = 16;
var GLOW_FROM = 84;
var REVEAL = 96;
function showsNext(index) {
  if (index < FLASH_FROM) return false;
  if (index >= GLOW_FROM) return true;
  const t = (index - FLASH_FROM) / (GLOW_FROM - FLASH_FROM);
  return Math.floor(2 + 26 * t * t) % 2 === 1;
}
function defineEvolution(spec, sprites, from, to, C15) {
  const pose = (sprite) => ({ x: WIDTH4 / 2, top: GROUND - sprite.height + 1, facing: 1, blink: false, move: -1, rest: -1 });
  return defineCritter({
    id: `${spec.id}-evolution`,
    name: `${spec.stages[from].name} evolving into ${spec.stages[to].name}`,
    blurb: `${spec.stages[from].name} glows, flashes, and evolves into ${spec.stages[to].name}.`,
    alt: `Animated pixel art of ${spec.stages[from].name} glowing white and evolving into ${spec.stages[to].name}`,
    width: WIDTH4,
    height: HEIGHT4,
    frames: EVOLVE_FRAMES,
    delayMs: 60,
    poster: REVEAL + 4,
    colourNames: spec.colourNames,
    bodyColour: "energy",
    accentColours: ["mark"],
    fixedColours: [],
    edgeColours: ["rim", "energy"],
    colourways: spec.colourways,
    draw(index) {
      const canvas = new Canvas(WIDTH4, HEIGHT4);
      const sprite = sprites[showsNext(index) ? to : from];
      const p = pose(sprite);
      const pixels = sprite.pixels[0][0];
      const glowing = index >= FLASH_FROM && index < REVEAL;
      stampSprite(canvas, sprite, p, glowing ? pixels.map((c) => c === 0 || c === C15.line ? c : C15.flash) : pixels);
      if (!glowing && index >= REVEAL && spec.effect === "fire") drawFlame(canvas, sprite, p, index, to === 3 ? 1 : 0, C15);
      const count = 8;
      for (let n = 0; n < count; n++) {
        const turn = TAU * n / count + TAU * index / 40;
        const burst = index >= REVEAL ? (index - REVEAL) * 1.6 : 0;
        const r = 30 + 4 * Math.sin(TAU * index / 20 + n) + burst;
        if (index < FLASH_FROM - 6 || r > 70) continue;
        const x = WIDTH4 / 2 + Math.cos(turn) * r;
        const y = GROUND - sprite.height / 2 + Math.sin(turn) * r * 0.6;
        dot(canvas, x, y, C15.energy);
        if ((index + n) % 2 === 0) {
          dot(canvas, x + 1, y, C15.energy);
          dot(canvas, x - 1, y, C15.energy);
          dot(canvas, x, y + 1, C15.energy);
          dot(canvas, x, y - 1, C15.energy);
        }
      }
      canvas.strengthenEdges([[C15.line, C15.rim]]);
      return canvas.pixels;
    }
  });
}

// src/critters/bulbasaur.ts
var BULBASAUR = {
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
....llllLll...`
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
..bbb....bbb.....bbbb....`
    }
  ]
};
var IVYSAUR = {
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
...llllllllllll...`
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
..bbbb.....bbb......bbbb....`
    }
  ]
};
var VENUSAUR = {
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
.bbbbbbbb....bbbbbb....bbbbbbb.....`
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
...LLLLllllllllllllllllLLLLL...`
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
....ssssssss....`
    }
  ]
};
var COLOUR_NAMES4 = [...SHARED_COLOURS, "skin", "spot", "leaf", "leafLo", "petal", "petalLo", "pollen"];
var fixed = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };
var bulbasaur = defineKanto({
  id: "bulbasaur",
  name: "Bulbasaur",
  blurb: "Bulbasaur, then Ivysaur, then Venusaur. Leaves drift off its back, and once a loop it lets fly a flurry of them.",
  alt: "Animated pixel art of Venusaur walking back and forth with leaves drifting off its flower and sending out a flurry of leaves",
  effect: "grass",
  stages: [BULBASAUR, BULBASAUR, IVYSAUR, VENUSAUR],
  colourNames: COLOUR_NAMES4,
  key: { b: "skin", s: "spot", l: "leaf", L: "leafLo", p: "petal", P: "petalLo", u: "pollen" },
  poster: 80,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed, energy: "#3f9e3a", mark: "#d86a9a", skin: "#70c8a8", spot: "#3e8a70", leaf: "#58b048", leafLo: "#3a8a30", petal: "#f08898", petalLo: "#d05870", pollen: "#f8d050" }
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed, energy: "#3f9e3a", mark: "#d89a00", skin: "#a8d860", spot: "#6a9a30", leaf: "#88c048", leafLo: "#5a9028", petal: "#f8b070", petalLo: "#d88040", pollen: "#f8e070" }
    }
  ]
});

// src/critters/cat.ts
var WIDTH5 = 180;
var HEIGHT5 = 120;
var FRAMES5 = 200;
var MARGIN5 = 2;
var LOCAL3 = 90;
var ORIGIN_X = LOCAL3 / 2;
var ORIGIN_Y = 76;
var FLOOR2 = [WIDTH5 / 2, 96];
var BREATHS = 5;
var FLICKS = 3;
var SLOW_START = 92;
var SLOW_END = 158;
var SLOW_RAMP = 16;
var HEARTS = [
  { start: SLOW_START + 18, side: 1 },
  { start: SLOW_START + 34, side: -1 }
];
var HEART_LIFE = 48;
var HEART_RISE = 26;
var TWITCHES = [34, 176];
var TAIL_SAMPLES = 40;
var MARKS2 = [
  [],
  [[0, 5]],
  [
    [-3, 4],
    [3, 4]
  ],
  [
    [-5, 3],
    [0, 5],
    [5, 3]
  ]
];
var EYE_WIDTH = [3, 3, 5, 5];
var EYE_HEIGHT = [3, 4, 4, 5];
var EYE_GAP = [4, 4, 5, 6];
var COLOUR_NAMES5 = [
  "rim",
  "line",
  "body",
  "bodyHi",
  "bodyLo",
  "bib",
  "earIn",
  "iris",
  "eye",
  "lid",
  "white",
  "nose",
  "ribbon",
  "bell",
  "heart",
  "wing"
];
var C4 = colourIndexes(COLOUR_NAMES5);
var TAIL = [
  [11, 5],
  [22, 5],
  [31, 10],
  [32, 18],
  [28, 24],
  [23, 25]
];
var TAIL_WEIGHT2 = [0, 0.1, 0.3, 0.55, 0.8, 1];
var RINGS = [0.46, 0.64, 0.82];
var HEART_ART = [".X.X.", "XXXXX", ".XXX.", "..X.."];
var BUTTERFLY_PATH = [
  [36, 62],
  [46, 24],
  [90, 16],
  [134, 26],
  [146, 62],
  [134, 100],
  [96, 106],
  [50, 98]
];
var FLAP = [
  ["ww.b.ww", "wwwbwww", "wwwbwww", ".w.b.w."],
  [".w.b.w.", "wwwbwww", ".wwbww.", "..wbw.."],
  ["..wbw..", "..wbw..", "..wbw..", "...b..."],
  [".w.b.w.", "wwwbwww", ".wwbww.", "..wbw.."]
];
var LOOK_FROM = 20;
function butterflyPath(mood) {
  if (mood !== "resting") return roam(BUTTERFLY_PATH, mood, FRAMES5);
  return flightPath(
    BUTTERFLY_PATH.map(([x, y]) => [34 + (x - 90) * 0.2, 44 + (y - 60) * 0.2]),
    FRAMES5
  );
}
function buildPoses4({ mood }) {
  const blinks = blinkFrames(mood, [24, 60, 188], FRAMES5);
  const breaths = cyclesFor(mood, BREATHS);
  const flicks = cyclesFor(mood, FLICKS);
  const { x, y } = butterflyPath(mood);
  const gaze = smooth(x, 13);
  return Array.from({ length: FRAMES5 }, (_, i) => {
    const edge = Math.min(i - SLOW_START, SLOW_END - i);
    const twitch = Math.max(0, ...TWITCHES.map((at) => 1 - Math.abs(i - at) / 5));
    return {
      breath: Math.sin(TAU * breaths * i / FRAMES5) > 0.2 ? 1 : 0,
      tail: TAU * flicks * i / FRAMES5,
      slow: i >= SLOW_START && i <= SLOW_END ? clamp(edge / SLOW_RAMP, 0, 1) : 0,
      twitch,
      blink: blinks.has(i),
      fly: [x[i], y[i]],
      flap: i % FLAP.length,
      look: Math.abs(gaze[i] - FLOOR2[0]) < LOOK_FROM ? 0 : Math.sign(gaze[i] - FLOOR2[0])
    };
  });
}
function ellipse2(mask, cx, cy, rx, ry) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) mask.addPixel(x, y);
    }
  }
  return mask;
}
function box(mask, x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) mask.addPixel(x, y);
  return mask;
}
function solid(canvas, shape, colour) {
  canvas.sticker(shape, colour, C4.line);
  canvas.fill(shape.minus(shape.moved(-2, -2)), C4.bodyLo);
  canvas.fill(shape.minus(shape.moved(1, 2)), C4.bodyHi);
}
function drawTail(canvas, pose, k, joy) {
  const rows = TAIL.map(([x, y], i) => {
    const w = TAIL_WEIGHT2[i];
    const wave = Math.sin(pose.tail - 1.1 * i) + 0.5 * Math.sin(2 * pose.tail - 1.9 * i + 1);
    return [(x + w * (4 * wave - 5 * joy)) * k, (y + w * (2.5 * Math.cos(pose.tail - 1.1 * i) + 1 * joy)) * k];
  });
  const [xs, ys] = openSpline(rows, TAIL_SAMPLES);
  const tail = canvas.mask();
  const spots = [];
  for (let s = 0; s < TAIL_SAMPLES; s++) {
    const u = s / (TAIL_SAMPLES - 1);
    const px = ORIGIN_X + xs[s];
    const py = ORIGIN_Y - ys[s];
    spots.push([px, py]);
    tail.addDisc(px, py, (3.1 - 0.9 * u) * k);
  }
  canvas.sticker(tail, C4.body, C4.line);
  canvas.fill(tail.minus(tail.moved(-1, -1)), C4.bodyLo);
  const rings = canvas.mask();
  for (const u of RINGS) {
    const at = Math.round(u * (TAIL_SAMPLES - 1));
    const [x0, y0] = spots[at - 1];
    const [x1, y1] = spots[at + 1];
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [nx, ny] = [-(y1 - y0) / length, (x1 - x0) / length];
    const [cx, cy] = spots[at];
    const reach = 3.6 * k;
    rings.addLine([
      [cx - nx * reach, cy - ny * reach],
      [cx + nx * reach, cy + ny * reach]
    ]);
  }
  canvas.fill(rings.and(tail), C4.bodyLo);
}
function drawBody3(canvas, k) {
  const at = (x, y) => [ORIGIN_X + x * k, ORIGIN_Y - y * k];
  const floor = ORIGIN_Y;
  const belowFloor = () => box(canvas.mask(), 0, floor + 1, LOCAL3 - 1, LOCAL3 - 1);
  const torso = canvas.mask();
  ellipse2(torso, ...at(0, 14), 15 * k, 17 * k);
  for (const side of [-1, 1]) ellipse2(torso, ...at(side * 12, 9), 9.5 * k, 9.5 * k);
  const lower = torso.minus(belowFloor());
  solid(canvas, lower, C4.body);
  const bib = canvas.mask().addPolygon([at(-6, 29), at(6, 29), at(8, 14), at(0, 8), at(-8, 14)]);
  canvas.fill(bib.and(lower), C4.bib);
  const stripes = canvas.mask();
  for (const side of [-1, 1]) {
    for (const [y, length] of [
      [18, 4],
      [13, 5],
      [8, 4]
    ]) {
      const x = ORIGIN_X + round(side * 13 * k);
      const row = ORIGIN_Y - round(y * k);
      for (let n = 0; n < round(length * k); n++) stripes.addPixel(x + side * n * -1, row);
    }
  }
  canvas.fill(stripes.and(lower), C4.bodyLo);
  for (const side of [-1, 1]) {
    const cx = ORIGIN_X + side * round(5.5 * k);
    const column = box(canvas.mask(), cx - 2, floor - round(19 * k), cx + 2, floor);
    const leg = ellipse2(column, cx + side * 0.4, floor - 1.2 * k - 0.6, 3.2 * k + 1.4, 2.2 * k + 1).minus(belowFloor());
    canvas.sticker(leg, C4.body, C4.line);
    const sock = leg.and(box(canvas.mask(), 0, floor - round(5 * k), LOCAL3 - 1, floor));
    canvas.fill(sock, C4.bib);
    canvas.fill(leg.minus(leg.moved(-1, -1)).minus(sock), C4.bodyLo);
    canvas.fill(leg.minus(leg.moved(1, 1)).minus(sock), C4.bodyHi);
    if (k > 0.6) {
      const toe = cx - (side > 0 ? 1 : 0);
      canvas.fill(canvas.mask().addPixel(toe, floor - 1).addPixel(toe, floor - 2).addPixel(toe + 2, floor - 1), C4.line);
    }
  }
}
function drawCollar(canvas, k) {
  const top = ORIGIN_Y - round(26 * k);
  const thickness = Math.max(1, round(2.6 * k));
  const half = round(8 * k);
  const body = canvas.mask();
  for (let i = 0; i < canvas.pixels.length; i++) body.bits[i] = canvas.pixels[i] ? 1 : 0;
  canvas.fill(box(canvas.mask(), ORIGIN_X - half, top, ORIGIN_X + half, top + thickness - 1).and(body), C4.ribbon);
  const size = k < 0.6 ? 1 : 2;
  canvas.fill(box(canvas.mask(), ORIGIN_X + 1 - size, top + thickness, ORIGIN_X, top + thickness + size - 1), C4.bell);
}
function drawHead2(canvas, pose, traits, k) {
  const { stage, marks } = traits;
  const lift = pose.breath;
  const cx = ORIGIN_X + (pose.slow > 0.5 ? 1 : 0);
  const cy = ORIGIN_Y - round(38 * k) - lift;
  const rx = 17 * k;
  const ry = 12.5 * k;
  const head = canvas.mask();
  ellipse2(head, cx, cy, rx, ry);
  const ears = canvas.mask();
  const inner = canvas.mask();
  const back = pose.slow * 1.5 * k;
  for (const side of [-1, 1]) {
    const jump = side > 0 ? pose.twitch : 0;
    const tipX = side * (14.5 - jump * 2) * k + side * back * 0.3;
    const tipY = (22 - jump * 3.5 - back) * k;
    ears.addPolygon([
      [cx + side * 16.5 * k, cy + 4 * k],
      [cx + tipX, cy - tipY],
      [cx + side * 3 * k, cy - 11 * k]
    ]);
    inner.addPolygon([
      [cx + side * 13.5 * k, cy - 2 * k],
      [cx + tipX * 0.9, cy - (tipY - 4.5 * k)],
      [cx + side * 7 * k, cy - 9.5 * k]
    ]);
  }
  const shape = canvas.mask().add(head).add(ears);
  solid(canvas, shape, C4.body);
  canvas.fill(inner.and(shape), C4.earIn);
  const muzzle = ellipse2(canvas.mask(), cx, cy + 4.6 * k + 0.6, 5.8 * k + 0.4, 3.6 * k + 0.4);
  canvas.fill(muzzle.and(head), C4.bib);
  const brow = canvas.mask();
  for (const [across, length2] of MARKS2[marks]) {
    const x = cx + round(across * k);
    for (let n = 0; n < Math.max(2, round(length2 * k)); n++) brow.addPixel(x, cy - round(ry) + 1 + n);
  }
  canvas.fill(brow.and(head), C4.bodyLo);
  drawEyes(canvas, pose, cx, cy, stage);
  const nose = canvas.mask();
  const noseY = cy + (stage < 2 ? 2 : 3);
  nose.addPixel(cx - 1, noseY).addPixel(cx, noseY).addPixel(cx + 1, noseY).addPixel(cx, noseY + 1);
  canvas.fill(nose, C4.nose);
  const mouth = canvas.mask();
  const mouthY = noseY + 2;
  if (pose.slow > 0.5) {
    mouth.addPixel(cx - 3, mouthY - 1).addPixel(cx - 2, mouthY).addPixel(cx - 1, mouthY).addPixel(cx, mouthY - 1);
    mouth.addPixel(cx + 1, mouthY).addPixel(cx + 2, mouthY).addPixel(cx + 3, mouthY - 1);
  } else {
    mouth.addPixel(cx, mouthY - 1).addPixel(cx - 1, mouthY).addPixel(cx + 1, mouthY);
    if (stage > 1) mouth.addPixel(cx - 2, mouthY - 1).addPixel(cx + 2, mouthY - 1);
  }
  canvas.fill(mouth.and(head), C4.line);
  const whiskers = canvas.mask();
  const lifted = pose.slow > 0.5 ? 1 : 0;
  const inset = round(rx) - 2;
  const length = 4 + round(5 * k);
  for (const side of [-1, 1]) {
    const x0 = cx + side * inset;
    const x1 = cx + side * (round(rx) + length);
    for (const [dy, tilt] of [
      [1, -2],
      [4, 1],
      [7, 4]
    ]) {
      const y0 = cy + round((dy - 1) * k) + 1;
      whiskers.addLine([
        [x0, y0],
        [x1, y0 + round(tilt * k) - lifted]
      ]);
    }
  }
  canvas.fill(whiskers.minus(head), C4.line);
}
function drawEyes(canvas, pose, cx, cy, stage) {
  const w = EYE_WIDTH[stage];
  const h = EYE_HEIGHT[stage];
  const gap = EYE_GAP[stage];
  const iris = canvas.mask();
  const pupils = canvas.mask();
  const lids = canvas.mask();
  const glints = canvas.mask();
  for (const side of [-1, 1]) {
    const left = cx + side * gap - (w - 1) / 2 + pose.look;
    const top = cy - h;
    if (pose.slow > 0.67) {
      for (let x = 0; x < w; x++) lids.addPixel(left + x, top + 1 + (x === 0 || x === w - 1 ? 1 : 0));
      continue;
    }
    if (pose.blink) {
      for (let x = 0; x < w; x++) lids.addPixel(left + x, top + Math.ceil(h / 2));
      continue;
    }
    const shut = pose.slow > 0.34 ? Math.ceil(h / 2) : 0;
    for (let y = shut; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const corner = w > 3 && (y === 0 || y === h - 1) && (x === 0 || x === w - 1);
        if (!corner) iris.addPixel(left + x, top + y);
      }
      pupils.addPixel(left + (w - 1) / 2, top + y);
    }
    if (shut) for (let x = 0; x < w; x++) lids.addPixel(left + x, top + shut - 1);
    else glints.addPixel(left + (w > 3 ? 1 : 0), top);
  }
  canvas.fill(iris, C4.iris);
  canvas.fill(pupils, C4.eye);
  canvas.fill(lids, C4.lid);
  canvas.fill(glints, C4.white);
}
function renderSprite3(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const canvas = new Canvas(LOCAL3, LOCAL3);
  drawTail(canvas, pose, k, pose.slow);
  drawBody3(canvas, k);
  drawCollar(canvas, k);
  drawHead2(canvas, pose, traits, k);
  canvas.strengthenEdges([[C4.line, C4.rim]]);
  return canvas;
}
var prepare3 = perTraits((traits) => buildPoses4(traits));
function drawHearts(frame, index, k) {
  for (const { start, side } of HEARTS) {
    const age = (index - start + FRAMES5) % FRAMES5;
    if (age >= HEART_LIFE) continue;
    const drift = Math.sin(TAU * age / 24) * 2;
    const x = FLOOR2[0] + side * round(21 * k) + round(drift) - 2;
    const y = FLOOR2[1] - round(46 * k) - round(HEART_RISE * age / HEART_LIFE) - 2;
    HEART_ART.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const px = x + dx;
        const py = y + dy;
        if (row[dx] === "X" && px >= MARGIN5 && px < WIDTH5 - MARGIN5 && py >= MARGIN5 && py < HEIGHT5 - MARGIN5) {
          frame.pixels[py * WIDTH5 + px] = C4.heart;
        }
      }
    });
  }
}
function drawButterfly(frame, pose) {
  const left = round(pose.fly[0]) - 3;
  const top = round(pose.fly[1]) - 1;
  FLAP[pose.flap].forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === ".") continue;
      const px = left + dx;
      const py = top + dy;
      if (px >= MARGIN5 && px < WIDTH5 - MARGIN5 && py >= MARGIN5 && py < HEIGHT5 - MARGIN5) {
        frame.pixels[py * WIDTH5 + px] = row[dx] === "b" ? C4.rim : C4.wing;
      }
    }
  });
}
function draw4(index, traits) {
  const poses = prepare3(traits);
  const frame = new Canvas(WIDTH5, HEIGHT5);
  drawButterfly(frame, poses[index]);
  drawHearts(frame, index, STAGE_SCALE[traits.stage]);
  renderSprite3(poses[index], traits).stampOnto(frame, FLOOR2[0] - ORIGIN_X, FLOOR2[1] - ORIGIN_Y, MARGIN5);
  return frame.pixels;
}
var cat = defineCritter({
  id: "cat",
  name: "Cat",
  blurb: "Sits flicking its tail and watching a butterfly, and once a loop gives a slow blink and floats up hearts.",
  alt: "Animated pixel art of a cat sitting with its tail flicking, watching a butterfly, then giving a slow blink and floating up little hearts",
  width: WIDTH5,
  height: HEIGHT5,
  frames: FRAMES5,
  delayMs: 60,
  poster: 20,
  colourNames: COLOUR_NAMES5,
  bodyColour: "body",
  accentColours: ["ribbon", "heart", "wing"],
  fixedColours: ["iris", "eye", "lid", "white", "nose", "earIn", "bell"],
  edgeColours: ["rim", "heart", "wing"],
  colourways: [
    {
      id: "marmalade",
      name: "Marmalade",
      colours: {
        rim: "#b4531a",
        line: "#5e2410",
        body: "#f0903a",
        bodyHi: "#ffb860",
        bodyLo: "#d06a1c",
        bib: "#fff0d4",
        earIn: "#ff9fa8",
        iris: "#8fd24e",
        eye: "#1c1010",
        lid: "#5e2410",
        white: "#ffffff",
        nose: "#ff8aa0",
        ribbon: "#d8404f",
        bell: "#ffd23f",
        heart: "#f2527a",
        wing: "#4a9be8"
      }
    },
    {
      id: "smoke",
      name: "Smoke",
      colours: {
        rim: "#5f6b80",
        line: "#272d3c",
        body: "#8f9aae",
        bodyHi: "#b6bfce",
        bodyLo: "#69748a",
        bib: "#eef1f6",
        earIn: "#f0a0b0",
        iris: "#e8b73a",
        eye: "#14121a",
        lid: "#272d3c",
        white: "#ffffff",
        nose: "#f0899b",
        ribbon: "#3a8fd0",
        bell: "#ffd23f",
        heart: "#f2527a",
        wing: "#e0902a"
      }
    },
    {
      id: "tuxedo",
      name: "Tuxedo",
      colours: {
        rim: "#7b8097",
        line: "#0c0c12",
        body: "#383845",
        bodyHi: "#56566a",
        bodyLo: "#1f1f2a",
        bib: "#f7f0e2",
        earIn: "#e8909c",
        iris: "#f2c53d",
        eye: "#0a0a0f",
        lid: "#f2c53d",
        white: "#ffffff",
        nose: "#f0899b",
        ribbon: "#e0453d",
        bell: "#ffd23f",
        heart: "#f2527a",
        wing: "#36b58f"
      }
    }
  ],
  draw: draw4
});

// src/critters/charmander.ts
var CHARMANDER = {
  name: "Charmander",
  emitter: [21, 7],
  marks: [13, 3],
  flame: [0, 12],
  layers: [
    {
      x: 0,
      y: 12,
      art: `
ff........
ff........
fff.......
.fff......
..ffff....
...fffff..
....ffffff`
    },
    {
      x: 6,
      y: 0,
      art: `
.....ffffff.....
...ffffffffff...
..ffffffffffff..
.ffffffffffWEff.
.ffffffffffEEfff
ffffffffffffffff
fffffffffffffff.
.ffffffffoooooo.
..ffffffffffff..
...ffffffffff...
...ffcccccfff...
..fffccccccfff..
..ffccccccc.ff..
...fccccccf.....
...fccccccf.....
...ffccccff.....
...fffffffff....
..ffff..ffff....
..fff....fff....`
    }
  ]
};
var CHARMELEON = {
  name: "Charmeleon",
  emitter: [27, 10],
  marks: [17, 5],
  flame: [0, 14],
  layers: [
    {
      x: 0,
      y: 14,
      art: `
RR..........
RR..........
RRR.........
.RRR........
..RRRR......
...RRRRR....
....RRRRRRR.
......RRRRRR`
    },
    {
      x: 8,
      y: 0,
      art: `
..R.................
..RR................
...RRRRRRR..........
...RRRRRRRRRR.......
..RRRRRRRRRRRRR.....
.RRRRRRRRRRRRRRRR...
.RRRRRRRRRRRRWERRRR.
RRRRRRRRRRRRREERRRRR
RRRRRRRRRRRRRRRRRRRR
.RRRRRRRRRRRRRRRRRR.
..RRRRRRRRRRoooooo..
...RRRRRRRRRRRRRR...
....RRRRRRRRRRR.....
....RRcccccRRR......
...RRccccccRRRR.....
...RRcccccccRRRR....
...RRcccccccR.RR....
...RRccccccRR.......
...RRRcccccRR.......
....RRRRRRRRRR......
....RRRR..RRRR......
...RRRR...RRRR......
...RRR.....RRR......`
    }
  ]
};
var CHARIZARD = {
  name: "Charizard",
  emitter: [39, 10],
  marks: [24, 5],
  flame: [2, 16],
  layers: [
    {
      x: 6,
      y: 0,
      art: `
TTTT............
TttTTT..........
.TtttTTT........
..TttttTTT......
..TtttttttTT....
...TttttttttT...
....TTtttttttT..
......TTTTTTTT..`
    },
    {
      x: 0,
      y: 4,
      art: `
TTTTT.................
TttTTTT...............
.TtttTTTT.............
.TtttttTTTT...........
..TtttttttTTT.........
..TttttttttTTT........
...TtttttttttTT.......
...TttttttttttTT......
....TtttttttttttT.....
....TTtttttttttttT....
.....TTTttttttttttT...
.......TTTTttttttTT...
..........TTTTTTTT....`
    },
    {
      x: 2,
      y: 16,
      art: `
zz.............
zz.............
zzz............
.zzz...........
..zzzz.........
...zzzzz.......
....zzzzzzzzzzz
......zzzzzzzzz`
    },
    {
      x: 12,
      y: 2,
      art: `
..zz............................
..zzz...........................
...zzzzzzzzz....................
...zzzzzzzzzzzz.................
..zzzzzzzzzzzzzzzz..............
.zzzzzzzzzzzzzzzzzzz............
.zzzzzzzzzzzzzzWEzzzzzz.........
zzzzzzzzzzzzzzEEzzzzzzzz........
zzzzzzzzzzzzzzzzzzzzzzzzzz......
.zzzzzzzzzzzzzzzzzzzzzzzzzz.....
..zzzzzzzzzzzzzzoooooooooo......
...zzzzzzzzzzzzzzzzzzzzz........
....zzzzzzzzzzzzzz..............
.....zzzzzzzzzzzzzz.............
.....zzzccccccczzzzz............
....zzcccccccccczzzzz...........
....zzccccccccccczzzzz..........
....zccccccccccczz..............
....zcccccccccccz...............
....zcccccccccczz...............
....zzcccccccczzz...............
.....zzzcccczzzz................
.....zzzzzzzzzzzz...............
....zzzzz...zzzzz...............
...zzzzzz...zzzzzz..............
...zzzzz.....zzzzz..............`
    }
  ]
};
var COLOUR_NAMES6 = [...SHARED_COLOURS, "orange", "red", "zard", "cream", "wing", "wingIn", "flame", "flameHi"];
var fixed2 = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff", flame: "#f8a030", flameHi: "#f8e070" };
var charmander = defineKanto({
  id: "charmander",
  name: "Charmander",
  blurb: "Charmander, then Charmeleon, then Charizard. Its tail flame flickers, and once a loop it breathes embers.",
  alt: "Animated pixel art of Charizard walking back and forth with its tail ablaze and breathing a burst of embers",
  effect: "fire",
  stages: [CHARMANDER, CHARMANDER, CHARMELEON, CHARIZARD],
  colourNames: COLOUR_NAMES6,
  key: { f: "orange", R: "red", z: "zard", c: "cream", T: "wing", t: "wingIn" },
  poster: 82,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed2, energy: "#e8602a", mark: "#3a8fd8", orange: "#f07830", red: "#c83028", zard: "#f07830", cream: "#f8e0a0", wing: "#3a6890", wingIn: "#90b8d8" }
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed2, energy: "#e8602a", mark: "#9a7ad8", orange: "#f8c040", red: "#e8b040", zard: "#4a4a58", cream: "#f8e0a0", wing: "#a02828", wingIn: "#e86050" }
    }
  ]
});

// src/critters/chespin.ts
var CHESPIN = {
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
...ggg.`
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
.mmmm..mmmmm..`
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
....mmmmmmmmmmm...`
    }
  ]
};
var QUILLADIN = {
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
.....mmmmmm....mmmmmm...`
    },
    {
      x: 20,
      y: 17,
      art: `
bbb..
bbbbb
.bbbb
..mmm
..mm.`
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
.....mmmmmmmmm....`
    }
  ]
};
var CHESNAUGHT = {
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
....gggggggggggggg........`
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
.mmmmmmmm....mmmmmmmmm..`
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
...mmm...`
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
....wwwwwwwwww....`
    }
  ]
};
var COLOUR_NAMES7 = [...SHARED_COLOURS, "shell", "shellLo", "face", "fur", "mane", "spike", "nose"];
var fixed3 = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };
var chespin = defineKanto({
  id: "chespin",
  name: "Chespin",
  blurb: "Chespin, then Quilladin, then Chesnaught. Leaves drift off its quills, and once a loop it fires a Pin Missile or raises a Spiky Shield.",
  alt: "Animated pixel art of Chesnaught walking back and forth, raising a Spiky Shield and lashing out with a Vine Whip",
  effect: "grass",
  moves: ["pins", "pins", "pins", "shield"],
  stages: [CHESPIN, CHESPIN, QUILLADIN, CHESNAUGHT],
  colourNames: COLOUR_NAMES7,
  key: { g: "shell", G: "shellLo", m: "face", b: "fur", w: "mane", r: "spike", n: "nose" },
  poster: 78,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed3, energy: "#3f9a3a", mark: "#e8602a", shell: "#80b850", shellLo: "#588838", face: "#e8c890", fur: "#a87048", mane: "#f8f4e8", spike: "#d85040", nose: "#d85040" }
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed3, energy: "#3f9a3a", mark: "#d86a9a", shell: "#d89850", shellLo: "#a06830", face: "#f0d8a8", fur: "#985840", mane: "#f8f0e0", spike: "#589848", nose: "#c84848" }
    }
  ]
});

// src/critters/dragon.ts
var WIDTH6 = 180;
var HEIGHT6 = 120;
var FRAMES6 = 200;
var MARGIN6 = 2;
var FLAP_CYCLES = 24;
var SWAY_CYCLES = 12;
var BURSTS = 3;
var SPARKS_PER_BURST = 4;
var LOCAL4 = 140;
var ORIGIN3 = LOCAL4 / 2;
var ELEVATION = 0.25;
var REST_YAW2 = 14 * Math.PI / 180;
var WAYPOINTS3 = [
  [44, 92],
  [72, 62],
  [104, 78],
  [134, 50],
  [136, 88],
  [110, 96],
  [82, 84],
  [92, 52],
  [66, 47],
  [40, 62]
];
var COLOUR_NAMES8 = [
  "rim",
  // silhouette edge: must read on light and dark pages
  "line",
  // lines between parts of the body
  "body",
  "bodyHi",
  "bodyLo",
  "belly",
  "bellyLo",
  "wingHi",
  "wing",
  "wingLo",
  "wingFar",
  "wingFarLo",
  "horn",
  "hornLo",
  "eye",
  "white",
  "fireOuter",
  "fireMid"
];
var C5 = colourIndexes(COLOUR_NAMES8);
var ART_KEY2 = {
  o: C5.body,
  h: C5.bodyHi,
  s: C5.bodyLo,
  c: C5.belly,
  d: C5.bellyLo,
  f: C5.wing,
  g: C5.wingLo,
  i: C5.horn,
  j: C5.hornLo,
  k: C5.eye,
  n: C5.line,
  w: C5.white
};
var HEAD_SIDE2 = parseArt(
  `
.i............................
..iii.........................
.....iiij.....................
........jiiii...........hh....
...jj....iihhhhhhh....hhhhoo..
.....jjj.oooookkoohhhhhhhhno..
........jssoooookwoooooooooooo
.......ffosooooooosssssssssss.
....gffffsooooonnnnnnnnnnnnnn.
.....gfffsoooccccccccwccc.....
......ggfssssddddddddd........
`,
  ART_KEY2
);
var HEAD_FRONT2 = parseArt(
  `
.i...................i.
..ii...............ii..
....ii...........ii....
.....ijhhhhhhhhhji.....
......ohhhhhhhhho......
......okkoooookko......
...ffsookwooowkoosff...
...gffsoohhhhhoosffg...
....fffsonooonosfff....
.....gfsooooooosfg.....
........snnnnns........
.........scccs.........
..........ddd..........
`,
  ART_KEY2
);
function withEyeShut2(art, [first, last]) {
  const pixels = art.pixels.slice();
  const columns = /* @__PURE__ */ new Set();
  for (let y = first; y < last; y++) {
    for (let x = 0; x < art.width; x++) {
      const at = y * art.width + x;
      if (pixels[at] === C5.white || pixels[at] === C5.eye) {
        pixels[at] = C5.body;
        columns.add(x);
      }
    }
  }
  for (const x of columns) pixels[(first + 1) * art.width + x] = C5.line;
  return { ...art, pixels };
}
function makeHead(side, eyeRows, front, anchors, noses) {
  const shut = withEyeShut2(side, eyeRows);
  return {
    side,
    sideLeft: flipArt(side),
    blink: shut,
    blinkLeft: flipArt(shut),
    front,
    anchor: anchors.side,
    frontAnchor: anchors.front,
    nose: noses.side,
    frontNose: noses.front
  };
}
var FULL_HEAD = makeHead(HEAD_SIDE2, [5, 7], HEAD_FRONT2, { side: [10, 10], front: [11, 10] }, { side: [28, 5], front: [11, 10] });
var HEAD_SIDE_SMALL = parseArt(
  `
.i...............
..iii............
....iijhhhh.hhh..
...jj.oookkhhhhn.
......soookwooooo
....gffsonnnnnnnn
.....gfsoocccccc.
.......ssssddddd.
`,
  ART_KEY2
);
var HEAD_FRONT_SMALL = parseArt(
  `
.i...........i.
..ii.......ii..
...ijhhhhhji...
....okkokko....
..ffsowhwosff..
...gsoohoosg...
.....snons.....
.....snnns.....
......scs......
.......d.......
`,
  ART_KEY2
);
var SMALL_HEAD = makeHead(HEAD_SIDE_SMALL, [3, 5], HEAD_FRONT_SMALL, { side: [8, 6], front: [7, 7] }, { side: [16, 4], front: [7, 7] });
var HEADS2 = [SMALL_HEAD, SMALL_HEAD, FULL_HEAD, FULL_HEAD];
var SPINE2 = [
  [15, 14, 3],
  [12, 9, 3.8],
  [7.5, 3, 6.2],
  [1, 0.5, 7.2],
  [-6, -0.5, 6],
  [-12.5, -2, 4.4],
  [-19, -3, 3.2],
  [-25.5, -2.5, 2.3],
  [-30.5, 1.5, 1.6],
  [-32.5, 7, 1.1]
];
var SAMPLES2 = 90;
var CHEST = 2 / 9;
var HIP2 = 4 / 9;
var SPIKES_AT = [0.1, 0.18, 0.55, 0.66, 0.77];
var SPINE_U2 = Float64Array.from({ length: SAMPLES2 }, (_, i) => i / (SAMPLES2 - 1));
var TAIL_WEIGHT3 = SPINE_U2.map((u) => clamp((u - HIP2) / (1 - HIP2), 0, 1) ** 1.5);
var NECK_WEIGHT = SPINE_U2.map((u) => clamp((CHEST - u) / CHEST, 0, 1));
var WING_WRIST = [8, 15];
var WING_TIPS = [
  [0, 34],
  [-14, 31],
  [-24, 22],
  [-28, 10]
];
var WING_ROOT = [-15, 0];
var WING_DROOP = 0.22;
var SHOULDER2 = [3, 6, 3];
var ARM = [
  [7, -3],
  [10, -6],
  [13, -6.5]
];
var LEG = [
  [-6, -3.5],
  [-10, -8],
  [-15, -9.5]
];
var LIMB_OFFSET2 = 4.5;
var STUD_PANELS = [1, 0, 2];
var SIZES = STAGE_SCALE.map((k) => {
  const along = ([a, b]) => [a * k, b * k];
  const scaled = (rows) => rows.map(([a, b]) => [a * k, b * k]);
  return {
    scale: k,
    spine: openSpline(SPINE2.map(([x, y, r]) => [x * k, y * k, r * k]), SAMPLES2),
    wrist: along(WING_WRIST),
    tips: WING_TIPS.map(along),
    root: along(WING_ROOT),
    shoulder: [SHOULDER2[0] * k, SHOULDER2[1] * k, SHOULDER2[2] * k],
    arm: scaled(ARM),
    leg: scaled(LEG),
    limbOffset: LIMB_OFFSET2 * k
  };
});
function buildPoses5({ mood }) {
  const { x, y, vx, vy } = roam(WAYPOINTS3, mood, FRAMES6);
  const yaw = yawFromTravel(vx, REST_YAW2, 0.7, 7);
  const pitch = smooth(vy.map((v) => clamp(-v * 0.24, -0.3, 0.3)), 9);
  const climb = smooth(vy.map((v) => clamp(-v / 1.2, -1, 1)), 9);
  const flap = cumulativePhase(climb.map((c) => 1 + 0.4 * c), cyclesFor(mood, FLAP_CYCLES));
  const sway = cyclesFor(mood, SWAY_CYCLES);
  const lift = mood === "resting" ? 0.55 : 0.75;
  const blinks = blinkFrames(mood, [28, 36, 128], FRAMES6);
  return Array.from({ length: FRAMES6 }, (_, i) => ({
    t: i / FRAMES6,
    x: x[i],
    y: y[i],
    vx: vx[i],
    flap: flap[i],
    lift: clamp(lift + 0.35 * climb[i], 0.45, 1),
    sway: TAU * sway * i / FRAMES6,
    blink: blinks.has(i),
    view: { yaw: yaw[i], pitch: pitch[i], elevation: ELEVATION, origin: ORIGIN3 }
  }));
}
function animatedSpine2(pose, size) {
  const [spineX, spineY, spineR] = size.spine;
  const k = size.scale;
  const y = new Float64Array(SAMPLES2);
  const z = new Float64Array(SAMPLES2);
  for (let i = 0; i < SAMPLES2; i++) {
    const tail = TAIL_WEIGHT3[i];
    y[i] = spineY[i] + tail * 3.2 * k * Math.sin(pose.sway - 3 * tail) + NECK_WEIGHT[i] * k * Math.sin(pose.flap + 1.2);
    z[i] = tail * 2.5 * k * Math.sin(pose.sway + 1);
  }
  return { x: spineX, y, z, radius: spineR };
}
var TUBE2 = { fill: C5.body, low: C5.bodyLo, high: C5.bodyHi, belly: C5.belly, bellyLow: C5.bellyLo, line: C5.line };
function drawBellyPlates(canvas, pose, spine, k, include) {
  const { x, y, z, radius } = spine;
  const dx = gradient(x);
  const dy = gradient(y);
  const belly = canvas.mask();
  canvas.pixels.forEach((colour, i) => {
    belly.bits[i] = colour === C5.belly ? 1 : 0;
  });
  const plates = canvas.mask();
  for (const u of bandPositions(0.1, 0.07, k, 6)) {
    if (!include(u)) continue;
    const j = Math.trunc(u * (SAMPLES2 - 1));
    const length = Math.hypot(dx[j], dy[j]);
    const r = radius[j];
    const underX = x[j] + -dy[j] / length * r * 0.72;
    const underY = y[j] + dx[j] / length * r * 0.72;
    const across = [-dy[j] / length * r * 0.45, dx[j] / length * r * 0.45];
    plates.addLine([
      project(pose.view, underX - across[0], underY - across[1], z[j]),
      project(pose.view, underX + across[0], underY + across[1], z[j])
    ]);
  }
  canvas.fill(plates.and(belly), C5.bellyLo);
}
function drawChain(canvas, pose, spine, k, include) {
  drawTube(canvas, pose.view, spine, TUBE2, (i) => include(SPINE_U2[i]), (i) => SPINE_U2[i] < 0.82);
  drawBellyPlates(canvas, pose, spine, k, include);
}
function drawSpikes(canvas, pose, spine, k) {
  const { x, y, z } = spine;
  const dx = gradient(x);
  const dy = gradient(y);
  const mask = canvas.mask();
  for (const u of SPIKES_AT) {
    const j = Math.trunc(u * (SAMPLES2 - 1));
    const length = Math.hypot(dx[j], dy[j]);
    const alongX = dx[j] / length;
    const alongY = dy[j] / length;
    const backX = alongY;
    const backY = -alongX;
    const r = spine.radius[j];
    const height = 1.4 * k + r * 0.3;
    const halfWidth = k + r * 0.14;
    const corner = (side) => project(
      pose.view,
      x[j] + backX * r * 0.7 + side * alongX * halfWidth,
      y[j] + backY * r * 0.7 + side * alongY * halfWidth,
      z[j]
    );
    const tip = project(
      pose.view,
      x[j] + backX * (r + height) + alongX * height * 0.5,
      y[j] + backY * (r + height) + alongY * height * 0.5,
      z[j]
    );
    mask.addPolygon([corner(-1), tip, corner(1)]);
  }
  canvas.sticker(mask, C5.wing, C5.line);
}
function drawWing(canvas, pose, side, size, marks) {
  const { wrist: WING_WRIST2, tips: WING_TIPS2, root: WING_ROOT2, shoulder: SHOULDER4, scale: k } = size;
  let power = clamp((pose.lift - 0.45) / 0.25, 0, 1);
  power = power * power * (3 - 2 * power);
  const amplitude = (12 + 38 * power) * Math.PI / 180;
  const centre = (46 - 24 * power) * Math.PI / 180;
  const inner = centre + amplitude * Math.sin(pose.flap);
  const outer = centre + 6 * Math.PI / 180 + 1.15 * amplitude * Math.sin(pose.flap - 0.85);
  const point = ([along, span]) => {
    const spanIn = Math.min(span, WING_WRIST2[1]);
    const spanOut = Math.max(0, span - WING_WRIST2[1]);
    const up = spanIn * Math.sin(inner) + spanOut * Math.sin(outer);
    const out = spanIn * Math.cos(inner) + spanOut * Math.cos(outer);
    return project(
      pose.view,
      SHOULDER4[0] + along,
      SHOULDER4[1] + up + Math.min(along, 0) * WING_DROOP,
      side * (SHOULDER4[2] + out)
    );
  };
  const near = side * Math.cos(pose.view.yaw) > 0;
  const shades = near ? [C5.wingHi, C5.wing, C5.wingHi, C5.wing] : [C5.wingFar, C5.wingFarLo, C5.wingFar, C5.wingFarLo];
  const shoulder = point([0, 0]);
  const wrist = point(WING_WRIST2);
  const tips = WING_TIPS2.map(point);
  const scallops = [...WING_TIPS2.keys()].map((i) => {
    const [a0, s0] = WING_TIPS2[i];
    const [a1, s1] = WING_TIPS2[i + 1] ?? WING_ROOT2;
    const midA = (a0 + a1) / 2;
    const midS = (s0 + s1) / 2;
    return point([midA + (WING_WRIST2[0] - midA) * 0.28, midS + (WING_WRIST2[1] - midS) * 0.28]);
  });
  const last = tips.length - 1;
  const panels = tips.map(
    (tip, i) => i < last ? canvas.mask().addPolygon([wrist, tip, scallops[i], tips[i + 1]]) : canvas.mask().addPolygon([wrist, tip, scallops[i], point(WING_ROOT2), shoulder])
  );
  const arm = canvas.mask();
  for (let n = 0; n < 8; n++) {
    const f = n / 7;
    arm.addDisc(
      shoulder[0] + (wrist[0] - shoulder[0]) * f,
      shoulder[1] + (wrist[1] - shoulder[1]) * f,
      (1.9 - 0.9 * f) * k
    );
  }
  const outlined = canvas.mask().add(arm);
  for (const panel of panels) outlined.add(panel);
  const fingers = canvas.mask();
  for (const tip of tips) fingers.addLine([wrist, tip]);
  const edgeOn = Math.abs(tips[0][1] - wrist[1]) < 4 * k;
  const bone = near ? C5.body : C5.bodyLo;
  const outline = outlined.grown();
  canvas.fill(outline, C5.line);
  panels.forEach((panel, i) => canvas.fill(panel, edgeOn ? shades[1] : shades[i]));
  if (!edgeOn) {
    canvas.fill(fingers.grown().minus(outline), C5.line);
    canvas.fill(fingers, bone);
  }
  canvas.fill(arm, bone);
  if (!edgeOn) {
    const studs = canvas.mask();
    for (const i of STUD_PANELS.slice(0, marks)) {
      const [cx, cy] = [(tips[i][0] + tips[i + 1][0]) / 2, (tips[i][1] + tips[i + 1][1]) / 2];
      const x = round(wrist[0] + (cx - wrist[0]) * 0.62);
      const y = round(wrist[1] + (cy - wrist[1]) * 0.62);
      studs.addDisc(x, y, 1.1 + 0.8 * size.scale);
    }
    const membrane = canvas.mask();
    for (const panel of panels) membrane.add(panel);
    canvas.fill(studs.and(membrane), near ? C5.horn : C5.hornLo);
  }
}
function placeHead(pose, spine, head) {
  const [hx, hy] = project(pose.view, spine.x[0], spine.y[0], spine.z[0]);
  const cosYaw = Math.cos(pose.view.yaw);
  let art;
  let [anchorX, anchorY] = head.anchor;
  let [noseX, noseY] = head.nose;
  let facing = 1;
  if (Math.abs(cosYaw) > 0.5) {
    if (cosYaw < 0) {
      art = pose.blink ? head.blinkLeft : head.sideLeft;
      anchorX = art.width - 1 - anchorX;
      noseX = art.width - 1 - noseX;
      facing = -1;
    } else {
      art = pose.blink ? head.blink : head.side;
    }
  } else {
    art = head.front;
    [anchorX, anchorY] = head.frontAnchor;
    [noseX, noseY] = head.frontNose;
    facing = 0;
  }
  const left = round(hx) - anchorX;
  const top = round(hy) - anchorY;
  return { art, left, top, nose: [left + noseX, top + noseY], facing };
}
function drawHead3(canvas, pose, spine, head) {
  const { art, left, top } = placeHead(pose, spine, head);
  canvas.stampArt(art, left, top, C5.line);
}
function drawTailFin(canvas, pose, spine, k) {
  const last = SAMPLES2 - 1;
  const at = (i) => project(pose.view, spine.x[i], spine.y[i], spine.z[i]);
  const [tipX, tipY] = at(last);
  const [backX, backY] = at(last - 6);
  let dx = tipX - backX;
  let dy = tipY - backY;
  const length = Math.hypot(dx, dy);
  if (length < 1) {
    dx = 0;
    dy = -1;
  } else {
    dx /= length;
    dy /= length;
  }
  const reach = 9 * k;
  const half = 3.4 * k;
  const point = (along, across) => [
    tipX + dx * along - dy * across,
    tipY + dy * along + dx * across
  ];
  const outline = [point(0, 0), point(reach * 0.4, half), point(reach, 0), point(reach * 0.4, -half)];
  const fin = canvas.mask().addPolygon(outline);
  canvas.sticker(fin, C5.wing, C5.line);
  const vein = canvas.mask().addLine([point(reach * 0.15, 0), point(reach * 0.85, 0)]);
  canvas.fill(vein.and(fin), C5.wingLo);
}
function renderSprite4(pose, traits) {
  const size = SIZES[traits.stage];
  const k = size.scale;
  const canvas = new Canvas(LOCAL4, LOCAL4);
  const spine = animatedSpine2(pose, size);
  const cosYaw = Math.cos(pose.view.yaw);
  const sinYaw = Math.sin(pose.view.yaw);
  const parts = [[-0.5, () => drawSpikes(canvas, pose, spine, k)]];
  let tailDepth;
  if (Math.abs(cosYaw) > 0.5) {
    tailDepth = 0;
    parts.push([0, () => drawChain(canvas, pose, spine, k, () => true)]);
  } else {
    tailDepth = -8;
    parts.push([-8, () => drawChain(canvas, pose, spine, k, (u) => u >= HIP2)]);
    parts.push([0, () => drawChain(canvas, pose, spine, k, (u) => u >= CHEST && u <= HIP2 + 0.02)]);
    parts.push([8, () => drawChain(canvas, pose, spine, k, (u) => u <= CHEST + 0.02)]);
  }
  for (const side of [1, -1]) {
    parts.push([side * cosYaw * 15 - sinYaw * 5, () => drawWing(canvas, pose, side, size, traits.marks)]);
    const near = side * cosYaw > 0;
    const limb = { fill: near ? C5.body : C5.bodyLo, claw: near ? C5.horn : C5.hornLo, line: C5.line };
    const z = side * size.limbOffset;
    const { arm, leg } = size;
    parts.push([arm[0][0] * sinYaw + z * cosYaw, () => drawLimb(canvas, pose.view, arm, z, 2.3 * k, 1.3 * k, limb)]);
    parts.push([leg[0][0] * sinYaw + z * cosYaw, () => drawLimb(canvas, pose.view, leg, z, 3.6 * k, 1.6 * k, limb)]);
  }
  parts.push([12, () => drawHead3(canvas, pose, spine, HEADS2[traits.stage])]);
  parts.push([tailDepth + 0.5, () => drawTailFin(canvas, pose, spine, k)]);
  parts.sort((a, b) => a[0] - b[0]);
  for (const [, draw15] of parts) draw15();
  canvas.strengthenEdges([[C5.line, C5.rim]]);
  return canvas;
}
function spriteOffset2(pose, k) {
  const bob = 1.5 * k * pose.lift * Math.sin(pose.flap);
  return [round(pose.x) - ORIGIN3, round(pose.y + bob) - ORIGIN3];
}
function snoutSparks(poses, traits) {
  const size = SIZES[traits.stage];
  const head = HEADS2[traits.stage];
  return Array.from({ length: BURSTS * SPARKS_PER_BURST }, (_, n) => {
    const burst = Math.floor(n / SPARKS_PER_BURST);
    const birth = (20 + Math.floor(burst * FRAMES6 / BURSTS) + n % SPARKS_PER_BURST * 3) % FRAMES6;
    const pose = poses[birth];
    const { nose, facing } = placeHead(pose, animatedSpine2(pose, size), head);
    const [ox, oy] = spriteOffset2(pose, size.scale);
    return {
      birth,
      life: 9 + round(scatter(n, 0.754878) * 6),
      x: nose[0] + ox + facing,
      y: nose[1] + oy,
      vx: facing * 0.3 + (scatter(n, 0.56984) - 0.5) * 0.3,
      vy: -0.7 + scatter(n, 0.438744) * 0.35
    };
  });
}
var prepare4 = perTraits((traits) => {
  const poses = buildPoses5(traits);
  return { poses, embers: snoutSparks(poses, traits) };
});
function draw5(index, traits) {
  const { poses, embers } = prepare4(traits);
  const frame = new Canvas(WIDTH6, HEIGHT6);
  forEachSpark(embers, index, FRAMES6, (x, y, age) => {
    if (x >= MARGIN6 && x < WIDTH6 - MARGIN6 && y >= MARGIN6 && y < HEIGHT6 - MARGIN6) {
      frame.pixels[y * WIDTH6 + x] = age < 0.5 ? C5.fireMid : C5.fireOuter;
    }
  });
  const pose = poses[index];
  const [ox, oy] = spriteOffset2(pose, SIZES[traits.stage].scale);
  renderSprite4(pose, traits).stampOnto(frame, ox, oy, MARGIN6);
  return frame.pixels;
}
var dragon = defineCritter({
  id: "dragon",
  name: "Dragon",
  blurb: "Flaps, soars and turns to look at you, puffing little sparks.",
  alt: "Animated pixel art of a dragon with a spade-tipped tail, flapping its wings as it wanders around the frame",
  width: WIDTH6,
  height: HEIGHT6,
  frames: FRAMES6,
  delayMs: 60,
  poster: 46,
  colourNames: COLOUR_NAMES8,
  bodyColour: "body",
  accentColours: ["wingHi", "wing", "wingLo", "wingFar", "wingFarLo", "fireOuter", "fireMid"],
  fixedColours: ["horn", "hornLo", "eye", "white"],
  edgeColours: ["rim", "fireOuter", "fireMid"],
  colourways: [
    {
      id: "ember",
      name: "Ember",
      colours: {
        rim: "#a8322a",
        line: "#561418",
        body: "#c9403a",
        bodyHi: "#e8695a",
        bodyLo: "#9e2c30",
        belly: "#f0c46a",
        bellyLo: "#cf9a45",
        wingHi: "#6a4a8c",
        wing: "#4f3472",
        wingLo: "#3b2658",
        wingFar: "#432c60",
        wingFarLo: "#33214b",
        horn: "#f4ead0",
        hornLo: "#cdbb94",
        eye: "#1c0f12",
        white: "#ffffff",
        fireOuter: "#e9401c",
        fireMid: "#ff8a1f"
      }
    },
    {
      id: "frost",
      name: "Frost",
      colours: {
        rim: "#2f6fb0",
        line: "#173a6b",
        body: "#59a8e8",
        bodyHi: "#a7dcff",
        bodyLo: "#3a7fc9",
        belly: "#e6f6ff",
        bellyLo: "#b5dcf2",
        wingHi: "#6f7fe0",
        wing: "#4f5bc4",
        wingLo: "#3b3f99",
        wingFar: "#434aa8",
        wingFarLo: "#33377f",
        horn: "#f2fbff",
        hornLo: "#b9d6e8",
        eye: "#0f2240",
        white: "#ffffff",
        fireOuter: "#2a7de1",
        fireMid: "#45b4f5"
      }
    },
    {
      id: "moss",
      name: "Moss",
      colours: {
        rim: "#3f7d2a",
        line: "#1f4316",
        body: "#6fbf3f",
        bodyHi: "#a6e070",
        bodyLo: "#4d9a2b",
        belly: "#f2f5c2",
        bellyLo: "#d3dc8a",
        wingHi: "#2fa98c",
        wing: "#1f8a78",
        wingLo: "#176b66",
        wingFar: "#1c7a6e",
        wingFarLo: "#155a58",
        horn: "#fbf7d6",
        hornLo: "#d7cf94",
        eye: "#16240c",
        white: "#ffffff",
        fireOuter: "#2f9e2f",
        fireMid: "#67c93a"
      }
    }
  ],
  draw: draw5
});

// src/critters/fennekin.ts
var FENNEKIN = {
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
.....yyyyyy`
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
.ddd......ddd..`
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
.....wwwwwwww......`
    }
  ]
};
var BRAIXEN = {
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
....yyyyyy`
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
kk`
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
..rrrr...rrrr......`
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
....wwwwwwwwww....`
    }
  ]
};
var DELPHOX = {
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
kk`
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
...ddddd....ddddd..........`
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
....rr....................`
    }
  ]
};
var COLOUR_NAMES9 = [...SHARED_COLOURS, "coat", "red", "redLo", "fluff", "dark", "stick", "flame", "flameHi"];
var fixed4 = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };
var fennekin = defineKanto({
  id: "fennekin",
  name: "Fennekin",
  blurb: "Fennekin, then Braixen, then Delphox. Embers rise from its ears until it carries a burning stick, and once a loop it uses Ember or Mystical Fire.",
  alt: "Animated pixel art of Delphox walking back and forth with a burning wand, casting a swirl of Mystical Fire",
  effect: "fire",
  moves: ["stream", "stream", "stream", "mystical"],
  stages: [FENNEKIN, FENNEKIN, BRAIXEN, DELPHOX],
  colourNames: COLOUR_NAMES9,
  key: { y: "coat", r: "red", R: "redLo", w: "fluff", d: "dark", k: "stick" },
  poster: 78,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed4, energy: "#e8602a", mark: "#3a8fd8", coat: "#f8d058", red: "#d85038", redLo: "#a03428", fluff: "#fff8e8", dark: "#4a4048", stick: "#8a5c38", flame: "#f8a030", flameHi: "#ffe880" }
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed4, energy: "#e8602a", mark: "#3a8fd8", coat: "#e8dcc8", red: "#9868b8", redLo: "#704890", fluff: "#fffaf4", dark: "#504858", stick: "#7a5c50", flame: "#f8a030", flameHi: "#ffe880" }
    }
  ]
});

// src/critters/fox.ts
var WIDTH7 = 180;
var HEIGHT7 = 120;
var FRAMES7 = 200;
var MARGIN7 = 2;
var LOCAL5 = 96;
var ORIGIN_X2 = LOCAL5 / 2;
var GROUND2 = 70;
var TROTS = 16;
var SWAYS = 3;
var WAGS = 8;
var TURN = 0.05;
var EVENT_START = 104;
var EVENT_END = 136;
var POUNCE_HEIGHT = 12;
var TILT = 0.3;
var STRIDE = { resting: 0.5, steady: 1, lively: 1.2 };
var SWAY = { resting: 0.3, steady: 0.1, lively: 0.06 };
var BALANCE = { resting: 0.2, steady: 0.14, lively: 0.17 };
var WAG = { resting: 0, steady: 0, lively: 0.14 };
var WAYPOINTS4 = [
  [50, 82],
  [90, 78],
  [130, 84],
  [134, 100],
  [92, 104],
  [52, 100]
];
var TORSO = [-12, -18, 9, -9];
var SHOULDERS = [5, -22, 12, -9];
var CHEST2 = [7, -16, 12, -9];
var NECK = [10, -21];
var HEAD = [8, -30, 19, -19];
var SNOUT = [19, -25, 25, -19];
var JAW = [14, -22, 25, -19];
var EARS = [
  [9, -35, 12, -30],
  [14, -35, 17, -30]
];
var EAR_TIP = -33;
var EYE = [16.5, -26.5];
var NOSE = [22.5, -23.5];
var NOSE_SIZE = [[2, 1], [2, 1], [2, 2], [2, 2]];
var LEG2 = [-1.5, 0, 1.5, 10];
var SOCK_FROM = 6;
var NEAR_LEGS = [
  [8, -10, 0],
  [-8, -10, Math.PI]
];
var FAR_LEGS = [
  [5, -10, Math.PI],
  [-11, -10, 0]
];
var TAIL_BASE = [-12, -15];
var TAIL_ROOT = [-8, -2.5, 0, 2.5];
var BRUSH_JOINT = [-7, 0];
var TAIL_BRUSH = [-18, -4.5, 0, 4.5];
var TAIL_TIP = -13;
var BLAZE = [12.5, 19];
var BLAZE_DEPTH = 2.2;
var BANDS = [[], [], [-10.5], [-10.5, -4.5]];
var BAND_HALF = 0.9;
var COLOUR_NAMES10 = [
  "rim",
  "line",
  "body",
  "bodyHi",
  "bodyLo",
  "cream",
  "creamLo",
  "sock",
  "eye",
  "white",
  "nose"
];
var C6 = colourIndexes(COLOUR_NAMES10);
function eventAt(mood, i) {
  if (mood === "resting" || i < EVENT_START || i > EVENT_END) return 0;
  return clamp(Math.min(i - EVENT_START, EVENT_END - i) / 4, 0, 1);
}
function sample(values, at) {
  const low = Math.floor(at);
  const f = at - low;
  return values[(low % FRAMES7 + FRAMES7) % FRAMES7] * (1 - f) + values[((low + 1) % FRAMES7 + FRAMES7) % FRAMES7] * f;
}
function holdPath(mood, hold) {
  const path = roam(WAYPOINTS4, mood, FRAMES7);
  const rate = hold.map((h) => 1 - h);
  const total = rate.reduce((sum2, v) => sum2 + v, 0);
  const progress = new Float64Array(FRAMES7);
  let sum = 0;
  for (let i = 0; i < FRAMES7; i++) {
    progress[i] = sum * FRAMES7 / total;
    sum += rate[i];
  }
  const x = progress.map((p) => sample(path.x, p));
  const y = progress.map((p) => sample(path.y, p));
  const vx = x.map((_, i) => (x[(i + 1) % FRAMES7] - x[(i - 1 + FRAMES7) % FRAMES7]) / 2);
  const vy = y.map((_, i) => (y[(i + 1) % FRAMES7] - y[(i - 1 + FRAMES7) % FRAMES7]) / 2);
  return { x, y, vx, vy };
}
function facingOf(vx) {
  const out = new Array(FRAMES7).fill(1);
  let face = 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < FRAMES7; i++) {
      if (vx[i] > TURN) face = 1;
      else if (vx[i] < -TURN) face = -1;
      out[i] = face;
    }
  }
  return out;
}
function buildPoses6({ mood, stage }) {
  const swing = BALANCE[mood] / STAGE_SCALE[stage];
  const events = Float64Array.from({ length: FRAMES7 }, (_, i) => eventAt(mood, i));
  const hold = mood === "steady" ? events : new Float64Array(FRAMES7);
  const { x, y, vx, vy } = holdPath(mood, hold);
  const facing = facingOf(vx);
  const step2 = cumulativePhase(
    vx.map((v, i) => 0.3 + Math.hypot(v, vy[i])),
    cyclesFor(mood, TROTS)
  );
  const blinks = blinkFrames(mood, [40, 96, 172], FRAMES7);
  const sways = cyclesFor(mood, SWAYS);
  const wags = cyclesFor(mood, WAGS);
  const span = EVENT_END - EVENT_START;
  return Array.from({ length: FRAMES7 }, (_, i) => {
    const event = events[i];
    const t = clamp((i - EVENT_START) / span, 0, 1);
    const pouncing = mood === "lively" ? event : 0;
    const tilting = mood === "steady" ? event : 0;
    const stride = STRIDE[mood] * (1 - tilting);
    const balance = swing * Math.cos(step2[i]) * (1 - tilting);
    const sway = SWAY[mood] * Math.sin(TAU * sways * i / FRAMES7);
    const wag = WAG[mood] * Math.sin(TAU * wags * i / FRAMES7);
    const swish = 0.22 * tilting * Math.cos(TAU * 2 * t);
    const tail = (0.3 + balance + sway + wag + swish) * (1 - pouncing) + 0.08 * pouncing;
    const flick = swing * Math.sin(step2[i]) * (1 - tilting) * (1 - pouncing);
    return {
      x: x[i],
      y: y[i],
      facing: facing[i],
      step: step2[i],
      stride,
      bob: 0.8 * Math.abs(Math.sin(step2[i])) * stride,
      hop: mood === "lively" && i >= EVENT_START && i <= EVENT_END ? POUNCE_HEIGHT * Math.sin(Math.PI * t) : 0,
      pitch: 0.35 * Math.cos(Math.PI * t) * pouncing,
      reach: pouncing,
      tilt: tilting * (TILT + 0.12 * Math.sin(TAU * 2 * t)),
      tail,
      flick,
      blink: blinks.has(i)
    };
  });
}
function placementOf(pose, k) {
  const angle = -pose.facing * pose.pitch;
  return {
    k,
    facing: pose.facing,
    cos: Math.cos(angle),
    sin: Math.sin(angle),
    px: ORIGIN_X2,
    py: GROUND2 - (pose.bob + pose.hop) * k
  };
}
function toBody(at, x, y) {
  const dx = x - at.px;
  const dy = y - at.py;
  return [(dx * at.cos + dy * at.sin) / (at.k * at.facing), (-dx * at.sin + dy * at.cos) / at.k];
}
function toSprite(at, u, v) {
  const su = u * at.k * at.facing;
  const sv = v * at.k;
  return [at.px + su * at.cos - sv * at.sin, at.py + su * at.sin + sv * at.cos];
}
var FIXED = { pivot: [0, 0], angle: 0 };
function intoJoint({ pivot, angle, parent }, u, v) {
  const [pu, pv] = parent ? intoJoint(parent, u, v) : [u, v];
  const du = pu - pivot[0];
  const dv = pv - pivot[1];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [du * c + dv * s, -du * s + dv * c];
}
function outOfJoint({ pivot, angle, parent }, lu, lv) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const u = pivot[0] + lu * c - lv * s;
  const v = pivot[1] + lu * s + lv * c;
  return parent ? outOfJoint(parent, u, v) : [u, v];
}
function boxMask(canvas, at, joint, [u0, v0, u1, v1]) {
  const mask = canvas.mask();
  const corners = [
    [u0, v0],
    [u1, v0],
    [u0, v1],
    [u1, v1]
  ].map(([u, v]) => toSprite(at, ...outOfJoint(joint, u, v)));
  const left = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[0]))) - 1);
  const right = Math.min(canvas.width - 1, Math.ceil(Math.max(...corners.map((c) => c[0]))) + 1);
  const top = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[1]))) - 1);
  const bottom = Math.min(canvas.height - 1, Math.ceil(Math.max(...corners.map((c) => c[1]))) + 1);
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const [lu, lv] = intoJoint(joint, ...toBody(at, x, y));
      if (lu >= u0 && lu <= u1 && lv >= v0 && lv <= v1) mask.addPixel(x, y);
    }
  }
  return mask;
}
function boxesMask(canvas, at, joint, boxes) {
  const mask = canvas.mask();
  for (const box2 of boxes) mask.add(boxMask(canvas, at, joint, box2));
  return mask;
}
function onHead([u0, v0, u1, v1]) {
  return [u0 - NECK[0], v0 - NECK[1], u1 - NECK[0], v1 - NECK[1]];
}
function shade(canvas, mask, fill, high, low) {
  const lit = mask.minus(mask.moved(0, 1));
  canvas.fill(mask, fill);
  canvas.fill(mask.minus(mask.moved(0, -2)), low);
  canvas.fill(lit, high);
  return lit;
}
function legOf(pose, [hx, hy, phase]) {
  const front = hx > 0;
  const trot = 0.45 * pose.stride * Math.sin(pose.step + phase);
  const leap = front ? 0.9 : -0.8;
  const swing = trot * (1 - pose.reach) + leap * pose.reach;
  const lift = 1.8 * pose.stride * Math.max(0, Math.cos(pose.step + phase)) * (1 - pose.reach) + 2 * pose.reach;
  return { joint: { pivot: [hx, hy], angle: -swing }, lift };
}
function drawLegs(canvas, pose, at, legs, fill) {
  for (const hip of legs) {
    const { joint, lift } = legOf(pose, hip);
    const [u0, v0, u1, v1] = LEG2;
    const leg = boxMask(canvas, at, joint, [u0, v0, u1, v1 - lift]);
    canvas.sticker(leg, fill, C6.line);
    canvas.fill(boxMask(canvas, at, joint, [u0, SOCK_FROM, u1, v1 - lift]).and(leg), C6.sock);
  }
}
function drawTail2(canvas, pose, at, marks) {
  const joint = { pivot: TAIL_BASE, angle: pose.tail };
  const brush = { pivot: BRUSH_JOINT, angle: pose.flick, parent: joint };
  const tail = boxMask(canvas, at, joint, TAIL_ROOT).add(boxMask(canvas, at, brush, TAIL_BRUSH));
  canvas.sticker(tail, C6.body, C6.line);
  shade(canvas, tail, C6.body, C6.bodyHi, C6.bodyLo);
  const half = BAND_HALF / at.k;
  for (const band of BANDS[marks]) {
    canvas.fill(boxMask(canvas, at, brush, [band - half, -5, band + half, 5]).and(tail), C6.sock);
  }
  const tip = boxMask(canvas, at, brush, [TAIL_BRUSH[0] - 1, -5, TAIL_TIP, 5]).and(tail);
  canvas.fill(tip, C6.cream);
  canvas.fill(tip.minus(tip.moved(0, -1)), C6.creamLo);
}
function drawBody4(canvas, pose, at, marks) {
  const head = { pivot: NECK, angle: pose.tilt };
  const body = boxesMask(canvas, at, FIXED, [TORSO, SHOULDERS]).add(boxesMask(canvas, at, head, [HEAD, SNOUT, ...EARS].map(onHead)));
  canvas.sticker(body, C6.body, C6.line);
  const lit = shade(canvas, body, C6.body, C6.bodyHi, C6.bodyLo);
  const cream = boxMask(canvas, at, FIXED, CHEST2).add(boxMask(canvas, at, head, onHead(JAW))).and(body);
  canvas.fill(cream, C6.cream);
  canvas.fill(cream.minus(body.moved(0, -1)), C6.creamLo);
  const tips = boxesMask(
    canvas,
    at,
    head,
    EARS.map(([u0, v0, u1]) => onHead([u0, v0, u1, EAR_TIP]))
  ).and(body);
  canvas.fill(tips, C6.sock);
  if (marks > 0) {
    const top = HEAD[1];
    const blaze = boxMask(canvas, at, head, onHead([BLAZE[0], top, BLAZE[1], top + BLAZE_DEPTH / at.k]));
    canvas.fill(blaze.and(body).minus(lit), C6.cream);
  }
  return body;
}
function headPixel(pose, at, [u, v]) {
  const head = { pivot: NECK, angle: pose.tilt };
  const [x, y] = toSprite(at, ...outOfJoint(head, u - NECK[0], v - NECK[1]));
  return [round(x), round(y)];
}
function drawFace2(canvas, pose, at, body, stage) {
  const [ex, ey] = headPixel(pose, at, EYE);
  const bx = ex - at.facing;
  const eye = canvas.mask();
  const glint = canvas.mask();
  if (pose.blink) {
    eye.addPixel(ex, ey + 1).addPixel(bx, ey + 1);
  } else {
    eye.addPixel(ex, ey).addPixel(bx, ey).addPixel(ex, ey + 1).addPixel(bx, ey + 1);
    if (stage >= 2) glint.addPixel(ex, ey);
  }
  canvas.fill(eye.and(body), C6.eye);
  canvas.fill(glint.and(body), C6.white);
  const [nx, ny] = headPixel(pose, at, NOSE);
  const [across, down] = NOSE_SIZE[stage];
  const nose = canvas.mask();
  for (let y = ny; y < ny + down; y++) {
    let front = nx;
    while (body.bits[y * canvas.width + front + at.facing]) front += at.facing;
    for (let n = 0; n < across; n++) nose.addPixel(front - n * at.facing, y);
  }
  canvas.fill(nose.and(body), C6.nose);
}
function renderSprite5(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const at = placementOf(pose, k);
  const canvas = new Canvas(LOCAL5, LOCAL5);
  drawLegs(canvas, pose, at, FAR_LEGS, C6.bodyLo);
  drawTail2(canvas, pose, at, traits.marks);
  const body = drawBody4(canvas, pose, at, traits.marks);
  drawFace2(canvas, pose, at, body, traits.stage);
  drawLegs(canvas, pose, at, NEAR_LEGS, C6.body);
  canvas.strengthenEdges([[C6.line, C6.rim]]);
  return canvas;
}
var prepare5 = perTraits(buildPoses6);
function draw6(index, traits) {
  const pose = prepare5(traits)[index];
  const frame = new Canvas(WIDTH7, HEIGHT7);
  renderSprite5(pose, traits).stampOnto(frame, round(pose.x) - ORIGIN_X2, round(pose.y) - GROUND2, MARGIN7);
  return frame.pixels;
}
var fox = defineCritter({
  id: "fox",
  name: "Fox",
  blurb: "A blocky fox that trots about swishing its bushy tail. Steady, it stops to tilt its head; lively, it pounces.",
  alt: "Animated pixel art of a chunky, blocky fox with a white-tipped tail trotting around the frame, stopping to tilt its head or leaping in a pounce",
  width: WIDTH7,
  height: HEIGHT7,
  frames: FRAMES7,
  delayMs: 60,
  poster: 12,
  colourNames: COLOUR_NAMES10,
  bodyColour: "body",
  accentColours: ["sock"],
  fixedColours: ["cream", "creamLo", "eye", "white", "nose"],
  edgeColours: ["rim"],
  colourways: [
    {
      id: "russet",
      name: "Russet",
      colours: {
        rim: "#b0603c",
        line: "#3a1c10",
        body: "#e8772e",
        bodyHi: "#f59a55",
        bodyLo: "#c45a1c",
        cream: "#fff4e6",
        creamLo: "#ead8c0",
        sock: "#3a2a26",
        eye: "#1e1410",
        white: "#ffffff",
        nose: "#1e1410"
      }
    },
    {
      id: "arctic",
      name: "Arctic",
      colours: {
        rim: "#7d93b5",
        line: "#2c3a55",
        body: "#bfcfe6",
        bodyHi: "#d6e1f1",
        bodyLo: "#9fb3d1",
        cream: "#ffffff",
        creamLo: "#e6edf7",
        sock: "#5d79a6",
        eye: "#24314d",
        white: "#ffffff",
        nose: "#3b4a6b"
      }
    },
    {
      id: "silver",
      name: "Silver",
      colours: {
        rim: "#9aa3b0",
        line: "#1c1f25",
        body: "#5d6470",
        bodyHi: "#7d8592",
        bodyLo: "#444a54",
        cream: "#e6e9ee",
        creamLo: "#c3c8d0",
        sock: "#23262c",
        eye: "#101216",
        white: "#ffffff",
        nose: "#101216"
      }
    }
  ],
  draw: draw6
});

// src/critters/froakie.ts
var FROAKIE_HEAD = `
...yyy.....yyy...
..yyyyy...yyyyy..
..yyWEy...yyWEy..
.byyEEybbbyyEEyb.
bbbyyybbbbbyyybbb
bbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbb
.bbooooooooooobb.
..bbbbbbbbbbbbb..`;
var FROAKIE_FOAM = `
..ff..fff..fff..ff.
.ffffffffffffffffff
ffFfffFffffFfffFfff
.fff.ffff.ffff.fff.`;
var FROAKIE = {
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
wwwwww.......wwww.`
    },
    { x: 1, y: 8, art: FROAKIE_FOAM },
    { x: 3, y: 0, art: FROAKIE_HEAD }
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
ww....................`
      },
      { x: 4, y: 8, art: FROAKIE_FOAM },
      { x: 6, y: 0, art: FROAKIE_HEAD }
    ]
  }
};
var FROGADIER_HEAD = `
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
var FROGADIER_FOAM = `
...fff..ffff.fff.
.fffffffffffffff.
fffFfffFfffFfffff
ffffffffffffffff.
.ff..fff..fff....`;
var FROGADIER = {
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
.wwwww......wwwww...`
    },
    { x: 3, y: 10, art: FROGADIER_FOAM },
    { x: 4, y: 0, art: FROGADIER_HEAD }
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
ww.......................`
      },
      { x: 7, y: 10, art: FROGADIER_FOAM },
      { x: 9, y: 0, art: FROGADIER_HEAD }
    ]
  }
};
var GRENINJA_HEAD = `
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
var GRENINJA_SCARF = `
..tttttttttttt..
tttttttttttttttt
tttTTTttttTTTttt
.tttttttttttttt.`;
var GRENINJA = {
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
ttt........`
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
.ccccccc.......ccccccc...`
    },
    { x: 9, y: 11, art: GRENINJA_SCARF },
    { x: 9, y: 1, art: GRENINJA_HEAD }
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
.........ttttt`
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
cc..............................`
      },
      { x: 13, y: 10, art: GRENINJA_SCARF },
      { x: 14, y: 0, art: GRENINJA_HEAD }
    ]
  }
};
var COLOUR_NAMES11 = [...SHARED_COLOURS, "skin", "skinLo", "pale", "foam", "foamLo", "iris", "navy", "cream", "scarf", "scarfLo", "crest", "red"];
var fixed5 = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };
var froakie = defineKanto({
  id: "froakie",
  name: "Froakie",
  blurb: "Froakie, then Frogadier, then Greninja. Hops everywhere, and once a loop leaps to throw a Water Shuriken.",
  alt: "Animated pixel art of Greninja hopping back and forth, leaping into the air and throwing a Water Shuriken",
  effect: "water",
  gait: "hop",
  stages: [FROAKIE, FROAKIE, FROGADIER, GRENINJA],
  colourNames: COLOUR_NAMES11,
  key: { b: "skin", B: "skinLo", w: "pale", f: "foam", F: "foamLo", y: "iris", n: "navy", c: "cream", t: "scarf", T: "scarfLo", s: "crest", r: "red" },
  poster: 42,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed5, energy: "#3a8fd8", mark: "#e8602a", skin: "#68b0e0", skinLo: "#4080b8", pale: "#e8f4fa", foam: "#f4f8ff", foamLo: "#b8c8e0", iris: "#f8d840", navy: "#3a62a0", cream: "#f8ecb0", scarf: "#e888a0", scarfLo: "#b85c78", crest: "#88c8e8", red: "#e04850" }
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed5, energy: "#3a8fd8", mark: "#d86a9a", skin: "#70c8d0", skinLo: "#4898a8", pale: "#f0f8f0", foam: "#fff4e8", foamLo: "#d8c0b0", iris: "#f8a048", navy: "#383844", cream: "#f0f0f0", scarf: "#d84048", scarfLo: "#982838", crest: "#8890a0", red: "#f06050" }
    }
  ]
});

// src/critters/frog.ts
var WIDTH8 = 180;
var HEIGHT8 = 120;
var FRAMES8 = 200;
var MARGIN8 = 2;
var PAD_RX = 22;
var PAD_RY = 7;
var BOBS = 3;
var BREATHS2 = 12;
var BUZZ = 16;
var GLANCES = 2;
var PADS = [
  [120, 96],
  [120, 56],
  [66, 56],
  [66, 96]
];
var NOTCH = [0.5, 2.3, 3.7, 5.4];
var HOPS_FROM = 148;
var ARRIVE = 100;
var SPAN = FRAMES8 - HOPS_FROM + ARRIVE;
var FLIGHT = 10;
var CROUCH2 = 4;
var HOPS2 = { resting: 0, steady: 4, lively: 8 };
var FLY_ENTER = 84;
var FLY_HOVER = 100;
var MOUTH_OPEN = 116;
var TONGUE_HIT = 120;
var FLY_GONE = 126;
var GULP_FROM = 127;
var GULP_END = 142;
var FLY_START = [86, 3];
var DRIFT = [
  [-8, -2],
  [0, -7],
  [8, -3],
  [7, 5],
  [0, 2],
  [-7, 6]
];
var BUBBLES2 = 60;
var MARKS3 = [
  [],
  [[0, 22.5]],
  [
    [-2, 22],
    [2, 22]
  ],
  [
    [-2.2, 21],
    [0, 23.5],
    [2.2, 21]
  ]
];
var COLOUR_NAMES12 = [
  "rim",
  "line",
  "body",
  "bodyHi",
  "bodyLo",
  "belly",
  "bellyLo",
  "spot",
  "eye",
  "white",
  "blush",
  "mouth",
  "tongue",
  "bug",
  "pad",
  "padLo",
  "water"
];
var C7 = colourIndexes(COLOUR_NAMES12);
var smoothstep2 = (t) => t * t * (3 - 2 * t);
var squash = (since) => since < 4 ? -(1 - since / 4) : 0;
function stanceAt(index, hops) {
  const sit = (stretch, heading = false) => ({ from: 0, to: 0, t: -1, stretch, heading });
  if (hops === 0) return sit(0);
  const u = (index - HOPS_FROM + FRAMES8) % FRAMES8;
  if (u >= SPAN) return sit(squash(u - SPAN));
  const length = SPAN / hops;
  const j = Math.floor(u / length);
  const w = u - j * length;
  const leave = length - FLIGHT;
  const from = j % PADS.length;
  const to = (j + 1) % PADS.length;
  if (w < leave) {
    const crouch = w - (leave - CROUCH2) + 1;
    return { from, to, t: -1, stretch: crouch > 0 ? -crouch / CROUCH2 : j > 0 ? squash(w) : 0, heading: crouch > 0 };
  }
  const t = (w - leave) / FLIGHT;
  return { from, to, t, stretch: clamp(2 * Math.sin(Math.PI * t) - 0.6, -0.6, 1), heading: true };
}
function buildPoses7(traits) {
  const k = STAGE_SCALE[traits.stage];
  const { mood } = traits;
  const hops = HOPS2[mood];
  const drift = roam(DRIFT, mood, FRAMES8);
  const bobs = cyclesFor(mood, BOBS);
  const breaths = cyclesFor(mood, BREATHS2);
  const glances = cyclesFor(mood, GLANCES);
  const buzz = cyclesFor(mood, BUZZ);
  const blinks = blinkFrames(mood, [20, 66, 176], FRAMES8);
  const padAt = (pad, i) => [
    PADS[pad][0],
    PADS[pad][1] + 1 + round(Math.sin(TAU * bobs * i / FRAMES8 + pad * 1.9))
  ];
  const hoverAt = (i) => {
    const a = TAU * buzz * i / FRAMES8;
    const r = 2 + 1.2 * k;
    return [PADS[0][0] - 20 * k + drift.x[i] + r * Math.cos(a), PADS[0][1] - 26 * k + drift.y[i] + 0.7 * r * Math.sin(a)];
  };
  const flyAt = (i) => {
    const hover = hoverAt(i);
    if (i >= FLY_HOVER) return hover;
    const e = smoothstep2((i - FLY_ENTER) / (FLY_HOVER - FLY_ENTER));
    return [FLY_START[0] + (hover[0] - FLY_START[0]) * e, FLY_START[1] + (hover[1] - FLY_START[1]) * e];
  };
  const [hx, hy] = flyAt(TONGUE_HIT);
  const caught = [round(hx), round(hy)];
  const poses = Array.from({ length: FRAMES8 }, (_, i) => {
    const stance = stanceAt(i, hops);
    let x;
    let y;
    if (stance.t < 0) {
      [x, y] = padAt(stance.from, i);
    } else {
      const [x0, y0] = padAt(stance.from, i);
      const [x1, y1] = padAt(stance.to, i);
      x = x0 + (x1 - x0) * stance.t;
      y = y0 + (y1 - y0) * stance.t - (8 + 3 * k) * 4 * stance.t * (1 - stance.t);
    }
    const glance = Math.sin(TAU * glances * i / FRAMES8);
    let look = [glance > 0.6 ? 1 : glance < -0.6 ? -1 : 0, 0];
    if (stance.heading) {
      const dx = PADS[stance.to][0] - PADS[stance.from][0];
      const dy = PADS[stance.to][1] - PADS[stance.from][1];
      look = [Math.sign(dx), dy < -10 ? -1 : dy > 10 ? 1 : 0];
    }
    const flyOn = i >= FLY_ENTER && i < FLY_GONE;
    const stuck = i > TONGUE_HIT && i < FLY_GONE;
    const fly = flyOn && !stuck ? flyAt(i) : null;
    if (fly || stuck) {
      const [fx, fy] = fly ?? caught;
      if (i >= FLY_HOVER - 4) {
        const dx = fx - x;
        const dy = fy - (y - 24 * k);
        look = [Math.abs(dx) > 6 ? Math.sign(dx) : 0, dy < -6 ? -1 : dy > 6 ? 1 : 0];
      }
    }
    const out = i >= MOUTH_OPEN + 1 && i <= FLY_GONE;
    const half = i === MOUTH_OPEN || i === FLY_GONE + 1;
    const gulp = i >= GULP_FROM && i <= GULP_END ? Math.sin(Math.PI * (i - GULP_FROM) / (GULP_END - GULP_FROM)) : 0;
    let tongue = 0;
    if (i > MOUTH_OPEN && i <= TONGUE_HIT) tongue = (i - MOUTH_OPEN) / (TONGUE_HIT - MOUTH_OPEN);
    else if (stuck) tongue = 1 - (i - TONGUE_HIT) / (FLY_GONE - TONGUE_HIT);
    return {
      x,
      y,
      stretch: stance.stretch,
      look,
      mouth: out ? 1 : half ? 0.5 : 0,
      gulp,
      breath: Math.sin(TAU * breaths * i / FRAMES8),
      shut: blinks.has(i) || gulp > 0.35,
      tongue,
      fly,
      stuck,
      flap: i % 2 === 0
    };
  });
  return { poses, caught };
}
function ellipse3(mask, cx, cy, rx, ry) {
  const x0 = Math.max(0, Math.floor(cx - rx - 1));
  const x1 = Math.min(mask.width, Math.ceil(cx + rx + 2));
  const y0 = Math.max(0, Math.floor(cy - ry - 1));
  const y1 = Math.min(mask.height, Math.ceil(cy + ry + 2));
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1) mask.bits[y * mask.width + x] = 1;
    }
  }
  return mask;
}
function drawBubbles(canvas, bubbles2, index) {
  forEachSpark(bubbles2, index, FRAMES8, (x, y, age) => {
    const dots = age < 0.5 ? [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] : [[x, y]];
    for (const [px, py] of dots) {
      if (px >= MARGIN8 && px < WIDTH8 - MARGIN8 && py >= MARGIN8 && py < HEIGHT8 - MARGIN8) canvas.pixels[py * WIDTH8 + px] = C7.water;
    }
  });
}
function drawPad(canvas, pad, index, bobs) {
  const [cx, baseY] = PADS[pad];
  const cy = baseY + round(Math.sin(TAU * bobs * index / FRAMES8 + pad * 1.9));
  const shape = ellipse3(canvas.mask(), cx, cy, PAD_RX, PAD_RY);
  for (let y = cy - PAD_RY; y <= cy + PAD_RY; y++) {
    for (let x = cx - PAD_RX; x <= cx + PAD_RX; x++) {
      const nx = (x - cx) / PAD_RX;
      const ny = (y - cy) / PAD_RY;
      if (nx * nx + ny * ny < 0.02) continue;
      const turn = Math.abs(Math.atan2(ny, nx) - NOTCH[pad]);
      if (Math.min(turn, TAU - turn) < 0.17) shape.bits[y * canvas.width + x] = 0;
    }
  }
  canvas.fill(shape, C7.pad);
  canvas.fill(shape.minus(shape.moved(0, -1)), C7.padLo);
}
function drawFrog(canvas, pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const s = pose.stretch;
  const wf = 1 - 0.12 * s;
  const hf = 1 + 0.18 * s;
  const leap = Math.max(0, s);
  const ax = round(pose.x);
  const ay = round(pose.y);
  const across = (n) => round(n * k * wf);
  const up = (n) => n * k * hf;
  const mask = () => canvas.mask();
  const sink = pose.gulp > 0.2 ? Math.max(1, round(1.3 * k)) : 0;
  const headY = round(ay - up(15.5)) + sink;
  const head = ellipse3(mask(), ax, headY, 13.5 * k * wf, 8.5 * k * hf);
  const bodyY = round(ay - up(7)) + sink;
  const body = ellipse3(mask(), ax, bodyY, 11 * k * wf, 6.5 * k * hf);
  const eyeDist = 8.5;
  const eyeY = round(headY - up(6.2));
  const eyes = mask();
  const thighs = mask();
  const feet = mask();
  const arms = mask();
  const hands = mask();
  for (const side of [-1, 1]) {
    const ex = ax + side * across(eyeDist);
    eyes.addDisc(ex, eyeY, 5.5 * k);
    if (leap < 0.1) {
      const tx = ax + side * across(10.5);
      const ty = ay - up(4.5) + sink;
      ellipse3(thighs, tx, ty, 4.8 * k * wf, 4.5 * k * hf);
      const fx = ax + side * across(11);
      const fy = ay - up(1.2);
      ellipse3(feet, fx, fy, 4 * k * wf, Math.max(1.3, 1.8 * k));
      ellipse3(feet, fx - side * 2.2 * k, fy + 0.2 * k, 1.4 * k, 1.4 * k);
      ellipse3(feet, fx + side * 2.2 * k, fy + 0.2 * k, 1.4 * k, 1.4 * k);
      const armX = ax + side * across(6.5);
      const armY = ay - up(4) + sink;
      ellipse3(arms, armX, armY, Math.max(1.3, 1.8 * k), 3.2 * k * hf);
      const handX = ax + side * across(6.5);
      const handY = ay - up(1.2) + sink;
      ellipse3(hands, handX, handY, 1.9 * k, Math.max(1.1, 1.5 * k));
    } else {
      const tx = ax + side * across(7 + 4 * leap);
      const ty = ay - up(3 - 1 * leap) + sink;
      ellipse3(thighs, tx, ty, (4.5 - 1 * leap) * k * wf, (4.5 + 2 * leap) * k * hf);
      const fx = ax + side * across(9 + 5 * leap);
      const fy = ay - up(0.5 - 3 * leap);
      ellipse3(feet, fx, fy, (3.5 - 0.5 * leap) * k * wf, Math.max(1.3, 2.2 * k));
      const armX = ax + side * across(6 + 2 * leap);
      const armY = ay - up(6 + 3 * leap) + sink;
      ellipse3(arms, armX, armY, Math.max(1.3, 1.8 * k), 3.5 * k * hf);
      const handX = ax + side * across(6.5 + 2.5 * leap);
      const handY = ay - up(3.5 + 3.5 * leap) + sink;
      ellipse3(hands, handX, handY, 1.9 * k, Math.max(1.1, 1.5 * k));
    }
  }
  const silhouette = mask().add(head).add(body).add(eyes).add(thighs).add(feet).add(arms).add(hands);
  canvas.sticker(silhouette, C7.body, C7.line);
  canvas.fill(silhouette.minus(silhouette.moved(-1, -2)), C7.bodyLo);
  canvas.fill(silhouette.minus(silhouette.moved(1, 2)), C7.bodyHi);
  const pulse = 0.6 * k * pose.breath + 1.8 * k * pose.gulp;
  const bellyY = round(ay - up(5.2)) + sink;
  const belly = ellipse3(mask(), ax, bellyY, 7.5 * k * wf, 4.5 * k * hf + pulse).and(body);
  canvas.fill(belly, C7.belly);
  canvas.fill(belly.minus(belly.moved(0, -1)), C7.bellyLo);
  if (leap < 0.1) {
    for (const side of [-1, 1]) {
      const tx = ax + side * across(10.5);
      const ty = ay - up(4.5) + sink;
      const crease = ellipse3(mask(), tx - side * across(1.2), ty, 4.2 * k * wf, 4.2 * k * hf).and(body);
      canvas.fill(crease, C7.bodyLo);
    }
  }
  const spots = mask();
  for (const [dx, dy] of MARKS3[traits.marks]) spots.addDisc(ax + round(dx * k * wf), round(ay - up(dy)) + sink, Math.max(1.2, 1.6 * k));
  canvas.fill(spots.and(head), C7.spot);
  const cheeks = mask();
  for (const side of [-1, 1]) {
    const cx = ax + side * across(8.5);
    const cy = round(headY + up(1.5));
    for (let dx = -1; dx <= 1; dx++) {
      cheeks.addPixel(cx + dx, cy);
      if (k >= 0.85) cheeks.addPixel(cx + dx, cy + 1);
    }
  }
  canvas.fill(cheeks.and(head), C7.blush);
  const whiteR = Math.max(2.2, 4 * k);
  for (const side of [-1, 1]) {
    const ex = ax + side * across(eyeDist);
    const sclera = mask().addDisc(ex, eyeY, whiteR);
    if (pose.shut) {
      const lid = mask();
      const r = Math.trunc(whiteR);
      for (let dx = -r; dx <= r; dx++) {
        const curve = Math.abs(dx) <= 1 ? -1 : 0;
        lid.addPixel(ex + dx, eyeY + curve);
      }
      canvas.fill(lid.and(sclera), C7.line);
      continue;
    }
    canvas.fill(sclera, C7.white);
    const lookX = pose.look[0] * (k >= 0.85 ? 1.4 : 0.9);
    const lookY = pose.look[1] * (k >= 0.85 ? 1.4 : 0.9);
    const px = round(ex + lookX);
    const py = round(eyeY + lookY);
    const dark = mask();
    if (k >= 0.85) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          dark.addPixel(px + dx, py + dy);
        }
      }
      canvas.fill(dark.and(sclera), C7.eye);
    } else {
      dark.addPixel(px, py).addPixel(px + 1, py).addPixel(px, py + 1).addPixel(px + 1, py + 1);
      canvas.fill(dark.and(sclera), C7.eye);
    }
  }
  const mouthY = round(headY + up(3.5));
  if (pose.mouth <= 0) {
    const lip = mask();
    if (k >= 0.85) {
      lip.addPixel(ax - 2, mouthY - 1);
      lip.addPixel(ax - 1, mouthY);
      lip.addPixel(ax, mouthY + 1);
      lip.addPixel(ax + 1, mouthY);
      lip.addPixel(ax + 2, mouthY - 1);
    } else {
      lip.addPixel(ax - 1, mouthY);
      lip.addPixel(ax, mouthY + 1);
      lip.addPixel(ax + 1, mouthY);
    }
    canvas.fill(lip, C7.line);
    return [ax, mouthY];
  }
  const mouthRx = Math.max(2.5, round(3.6 * k * wf));
  const mouthRy = Math.max(2, round(2.8 * k * hf * pose.mouth));
  const mouthCenterY = mouthY + round(mouthRy / 2);
  const openMouth = ellipse3(mask(), ax, mouthCenterY, mouthRx, mouthRy);
  canvas.fill(openMouth.grown(), C7.line);
  canvas.fill(openMouth, C7.mouth);
  return [ax, mouthCenterY];
}
function drawTongue(canvas, pose, root, caught, k) {
  if (pose.tongue <= 0) return null;
  const tipX = round(root[0] + (caught[0] - root[0]) * pose.tongue);
  const tipY = round(root[1] + (caught[1] - root[1]) * pose.tongue);
  const line = canvas.mask().addLine([root, [tipX, tipY]]);
  const tongue = canvas.mask().add(line).add(line.moved(0, 1));
  if (k >= 0.85) tongue.add(line.moved(1, 0));
  tongue.addDisc(tipX, tipY, k >= 0.85 ? 1.5 : 1);
  canvas.fill(tongue, C7.tongue);
  return [tipX, tipY];
}
function drawFly(canvas, x, y, flap) {
  const wings = flap ? [[-2, -1], [-2, -2], [2, -1], [2, -2]] : [[-1, -1], [-1, -2], [1, -1], [1, -2]];
  const bug = [[-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], ...wings];
  for (const [dx, dy] of bug) {
    const px = x + dx;
    const py = y + dy;
    if (px >= MARGIN8 && px < WIDTH8 - MARGIN8 && py >= MARGIN8 && py < HEIGHT8 - MARGIN8) canvas.pixels[py * WIDTH8 + px] = C7.bug;
  }
}
var bubbles = makeSparks(
  BUBBLES2,
  FRAMES8,
  (birth) => {
    const [px, py] = PADS[birth % PADS.length];
    const side = Math.floor(birth / PADS.length) % 2 === 0 ? -1 : 1;
    return [px + side * (PAD_RX + 3 + birth % 5), py + 4];
  },
  { life: [12, 26], vx: [-0.04, 0.04], vy: [-0.9, -0.5] }
);
var prepare6 = perTraits(buildPoses7);
function draw7(index, traits) {
  const { poses, caught } = prepare6(traits);
  const pose = poses[index];
  const k = STAGE_SCALE[traits.stage];
  const canvas = new Canvas(WIDTH8, HEIGHT8);
  const bobs = cyclesFor(traits.mood, BOBS);
  drawBubbles(canvas, bubbles, index);
  PADS.forEach((_, pad) => drawPad(canvas, pad, index, bobs));
  const root = drawFrog(canvas, pose, traits);
  const tip = drawTongue(canvas, pose, root, caught, k);
  if (pose.fly) drawFly(canvas, round(pose.fly[0]), round(pose.fly[1]), pose.flap);
  else if (pose.stuck && tip) drawFly(canvas, tip[0], tip[1], pose.flap);
  canvas.strengthenEdges([[C7.line, C7.rim]]);
  return canvas.pixels;
}
var frog = defineCritter({
  id: "frog",
  name: "Frog",
  blurb: "Hops between lily pads, and once a loop flicks its tongue at a passing fly.",
  alt: "Animated pixel art of a round frog with big eyes hopping between lily pads and catching a fly with its tongue",
  width: WIDTH8,
  height: HEIGHT8,
  frames: FRAMES8,
  delayMs: 60,
  poster: 108,
  colourNames: COLOUR_NAMES12,
  bodyColour: "body",
  accentColours: ["spot"],
  fixedColours: ["eye", "white", "blush", "mouth", "tongue", "bug", "pad", "padLo", "water"],
  edgeColours: ["rim", "pad", "padLo", "tongue", "bug", "water"],
  colourways: [
    {
      id: "meadow",
      name: "Meadow",
      colours: {
        rim: "#3e8f2c",
        line: "#1e4a1c",
        body: "#86d14e",
        bodyHi: "#b4ec7d",
        bodyLo: "#55a533",
        belly: "#f1f7b4",
        bellyLo: "#cfdc86",
        spot: "#f0a830",
        eye: "#1b2a14",
        white: "#ffffff",
        blush: "#ff9a8a",
        mouth: "#7a2a3a",
        tongue: "#e8607c",
        bug: "#7d6bb8",
        pad: "#3aa874",
        padLo: "#258a5a",
        water: "#5ba8d4"
      }
    },
    {
      id: "cobalt",
      name: "Cobalt",
      colours: {
        rim: "#2d5db5",
        line: "#172d66",
        body: "#4a86e8",
        bodyHi: "#86b4ff",
        bodyLo: "#2f62bd",
        belly: "#dce9ff",
        bellyLo: "#a9c4f0",
        spot: "#ffd23f",
        eye: "#1b2a14",
        white: "#ffffff",
        blush: "#ff9a8a",
        mouth: "#7a2a3a",
        tongue: "#e8607c",
        bug: "#7d6bb8",
        pad: "#3aa874",
        padLo: "#258a5a",
        water: "#5ba8d4"
      }
    },
    {
      id: "tomato",
      name: "Tomato",
      colours: {
        rim: "#c24a24",
        line: "#6b2412",
        body: "#f0743e",
        bodyHi: "#ffa070",
        bodyLo: "#c8501f",
        belly: "#ffe6c2",
        bellyLo: "#f1c28c",
        spot: "#8c2a1a",
        eye: "#1b2a14",
        white: "#ffffff",
        blush: "#ff9a8a",
        mouth: "#7a2a3a",
        tongue: "#e8607c",
        bug: "#7d6bb8",
        pad: "#3aa874",
        padLo: "#258a5a",
        water: "#5ba8d4"
      }
    }
  ],
  draw: draw7
});

// src/critters/ghost.ts
var WIDTH9 = 180;
var HEIGHT9 = 120;
var FRAMES9 = 200;
var MARGIN9 = 2;
var BOBS2 = 6;
var HEM_CYCLES = 16;
var SPARKLES = 26;
var LOCAL6 = 90;
var ORIGIN4 = LOCAL6 / 2;
var RADIUS = 15;
var SKIRT = 20;
var HEM_LOBES = 4;
var BOO_START = 104;
var BOO_END = 130;
var WAYPOINTS5 = [
  [40, 50],
  [70, 30],
  [104, 44],
  [138, 26],
  [146, 62],
  [112, 78],
  [90, 58],
  [60, 76],
  [34, 70]
];
var MARKS4 = [
  [],
  [[0, -9]],
  [
    [-5, -8],
    [5, -8]
  ],
  [
    [-8, -6],
    [0, -9],
    [8, -6]
  ]
];
var EYE_GAP2 = [4, 5, 5, 6];
var COLOUR_NAMES13 = ["rim", "line", "body", "bodyHi", "bodyLo", "eye", "white", "blush", "mouth", "sparkle"];
var C8 = colourIndexes(COLOUR_NAMES13);
function buildPoses8({ mood, stage }) {
  const k = STAGE_SCALE[stage];
  const { x, y, vx } = roam(WAYPOINTS5, mood, FRAMES9);
  const look = smooth(vx.map((v) => clamp(v * 3.4, -4.5 * k, 4.5 * k)), 13);
  const lean = smooth(vx.map((v) => clamp(v * 1.8, -3 * k, 3 * k)), 21);
  const blinks = blinkFrames(mood, [30, 60, 170], FRAMES9);
  const bobs = cyclesFor(mood, BOBS2);
  const hem = cyclesFor(mood, HEM_CYCLES);
  return Array.from({ length: FRAMES9 }, (_, i) => {
    const edge = Math.min(i - BOO_START, BOO_END - i);
    const boo = i >= BOO_START && i <= BOO_END ? clamp(edge / 4, 0, 1) : 0;
    return {
      x: x[i],
      y: y[i] + 2.4 * k * Math.sin(TAU * bobs * i / FRAMES9),
      look: look[i],
      lean: lean[i],
      hem: TAU * hem * i / FRAMES9,
      boo,
      blink: blinks.has(i)
    };
  });
}
function drawBody5(canvas, pose, k) {
  const body = canvas.mask();
  const radius = RADIUS * k;
  const stretch = 3 * pose.boo * k;
  const flare = (2.6 + 1.4 * pose.boo) * k;
  const skirt = SKIRT * k + stretch;
  for (let y = Math.ceil(-radius) - round(stretch); y <= skirt + 4; y++) {
    const row = y + stretch;
    const down = Math.max(0, y) / skirt;
    const half = row < 0 ? Math.sqrt(Math.max(0, radius * radius - row * row)) : radius + down * flare;
    const shift = -pose.lean * down * down;
    for (let x = Math.trunc(-half - 6); x <= half + 6; x++) {
      const dx = x - shift;
      if (Math.abs(dx) > half) continue;
      const tuck2 = 4 * k * (Math.abs(dx) / half) ** 6;
      const hem = skirt - tuck2 + 2.2 * k * Math.sin(HEM_LOBES * Math.PI * (dx + half) / (2 * half) + pose.hem);
      if (y <= hem) body.addPixel(ORIGIN4 + x, ORIGIN4 + y);
    }
  }
  canvas.sticker(body, C8.body, C8.line);
  canvas.fill(body.minus(body.moved(-2, -2)), C8.bodyLo);
  canvas.fill(body.minus(body.moved(1, 2)), C8.bodyHi);
  return body;
}
function drawArms(canvas, pose, k) {
  const arms = canvas.mask();
  const lift = (5 + 16 * pose.boo) * k;
  const wave = 1.2 * k * Math.sin(pose.hem * 0.5);
  for (const side of [-1, 1]) {
    const reach = RADIUS * k + 1.5 * k + 3 * pose.boo * k;
    arms.addDisc(ORIGIN4 + side * reach, ORIGIN4 + 9 * k - lift + 5 * k + side * wave, 3.3 * k);
    arms.addDisc(ORIGIN4 + side * (reach - 2 * k), ORIGIN4 + 11 * k - lift + 5 * k + side * wave, 3 * k);
  }
  canvas.sticker(arms, C8.body, C8.line);
  canvas.fill(arms.minus(arms.moved(-1, -1)), C8.bodyLo);
}
function drawFace3(canvas, pose, body, k, stage) {
  const cx = ORIGIN4 + round(pose.look);
  const cy = ORIGIN4 - round(2 * k) - round(3 * pose.boo * k);
  const eyes = canvas.mask();
  const glints = canvas.mask();
  const gap = EYE_GAP2[stage];
  const tall = pose.boo > 0.5 ? 5 : 4;
  for (const side of [-1, 1]) {
    const left = cx + side * gap - 1;
    if (pose.blink) {
      for (let x = -1; x < 3; x++) eyes.addPixel(left + x, cy + 2);
      continue;
    }
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < 3; x++) {
        const bottomCorner = y === tall - 1 && x !== 1;
        if (!bottomCorner) eyes.addPixel(left + x, cy + y);
      }
    }
    glints.addPixel(left, cy);
  }
  canvas.fill(eyes, C8.eye);
  canvas.fill(glints, C8.white);
  const blush = canvas.mask();
  for (const side of [-1, 1]) {
    const bx = cx + side * (gap + (stage < 2 ? 3 : 4));
    for (let x = -1; x <= 1; x++) {
      blush.addPixel(bx + x, cy + 5);
      blush.addPixel(bx + x, cy + 6);
    }
  }
  canvas.fill(blush.and(body), C8.blush);
  const mouth = canvas.mask();
  if (pose.boo > 0.5) {
    mouth.addDisc(cx, cy + 9, 3.4);
    canvas.fill(mouth, C8.mouth);
  } else {
    mouth.addPixel(cx - 2, cy + 6).addPixel(cx - 1, cy + 7).addPixel(cx, cy + 7).addPixel(cx + 1, cy + 7).addPixel(cx + 2, cy + 6);
    canvas.fill(mouth, C8.line);
  }
}
function drawMarks3(canvas, pose, k, marks) {
  const spots = canvas.mask();
  for (const [dx, dy] of MARKS4[marks]) {
    const x = ORIGIN4 + round(dx * k) + round(pose.look / 2);
    const y = ORIGIN4 + round(dy * k) - round(3 * pose.boo * k);
    spots.addPixel(x, y).addPixel(x - 1, y).addPixel(x + 1, y).addPixel(x, y - 1).addPixel(x, y + 1);
  }
  canvas.fill(spots, C8.sparkle);
}
function renderSprite6(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const canvas = new Canvas(LOCAL6, LOCAL6);
  const body = drawBody5(canvas, pose, k);
  drawArms(canvas, pose, k);
  drawMarks3(canvas, pose, k, traits.marks);
  drawFace3(canvas, pose, body, k, traits.stage);
  canvas.strengthenEdges([[C8.line, C8.rim]]);
  return canvas;
}
function spriteOffset3(pose) {
  return [round(pose.x) - ORIGIN4, round(pose.y) - ORIGIN4];
}
var prepare7 = perTraits((traits) => {
  const k = STAGE_SCALE[traits.stage];
  const poses = buildPoses8(traits);
  const sparkles = makeSparks(
    SPARKLES,
    FRAMES9,
    (birth) => {
      const pose = poses[birth];
      const side = birth % 2 === 0 ? -1 : 1;
      return [pose.x + side * (6 + birth % 11) * k, pose.y + SKIRT * k + 4];
    },
    { life: [16, 34], vx: [-0.12, 0.12], vy: [-0.1, 0.22] }
  );
  return { poses, sparkles };
});
function draw8(index, traits) {
  const { poses, sparkles } = prepare7(traits);
  const frame = new Canvas(WIDTH9, HEIGHT9);
  forEachSpark(sparkles, index, FRAMES9, (x, y, age) => {
    const dots = age < 0.5 ? [
      [x, y],
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1]
    ] : [[x, y]];
    for (const [px, py] of dots) {
      if (px >= MARGIN9 && px < WIDTH9 - MARGIN9 && py >= MARGIN9 && py < HEIGHT9 - MARGIN9) {
        frame.pixels[py * WIDTH9 + px] = C8.sparkle;
      }
    }
  });
  const pose = poses[index];
  const [ox, oy] = spriteOffset3(pose);
  renderSprite6(pose, traits).stampOnto(frame, ox, oy, MARGIN9);
  return frame.pixels;
}
var ghost = defineCritter({
  id: "ghost",
  name: "Ghost",
  blurb: "Floats about, leaves sparkles, and stops once a loop to say boo.",
  alt: "Animated pixel art of a friendly ghost floating around the frame, leaving sparkles and stopping to say boo",
  width: WIDTH9,
  height: HEIGHT9,
  frames: FRAMES9,
  delayMs: 60,
  poster: 12,
  colourNames: COLOUR_NAMES13,
  bodyColour: "body",
  accentColours: ["sparkle"],
  fixedColours: ["eye", "white", "blush"],
  edgeColours: ["rim", "sparkle"],
  colourways: [
    {
      id: "moon",
      name: "Moon",
      colours: {
        rim: "#7d6fc0",
        line: "#4a3f86",
        body: "#f1edff",
        bodyHi: "#ffffff",
        bodyLo: "#cdc4ee",
        eye: "#2b2350",
        white: "#ffffff",
        blush: "#f7a8c4",
        mouth: "#5b3f7a",
        sparkle: "#9a86e8"
      }
    },
    {
      id: "mint",
      name: "Mint",
      colours: {
        rim: "#3f9c7f",
        line: "#1f5f4c",
        body: "#d9fbee",
        bodyHi: "#f4fffa",
        bodyLo: "#a4e6cd",
        eye: "#123a2f",
        white: "#ffffff",
        blush: "#f7b2a8",
        mouth: "#2d6b58",
        sparkle: "#3fb893"
      }
    },
    {
      id: "peach",
      name: "Peach",
      colours: {
        rim: "#c7704a",
        line: "#7c3f28",
        body: "#ffe9dc",
        bodyHi: "#fff7f1",
        bodyLo: "#f8c4a6",
        eye: "#3f1e10",
        white: "#ffffff",
        blush: "#ff9d8a",
        mouth: "#8a452c",
        sparkle: "#e0805a"
      }
    }
  ],
  draw: draw8
});

// src/critters/jellyfish.ts
var WIDTH10 = 180;
var HEIGHT10 = 120;
var FRAMES10 = 200;
var MARGIN10 = 2;
var PULSES = 8;
var MOTES = 30;
var LOCAL7 = 110;
var ORIGIN5 = LOCAL7 / 2;
var TOP2 = 34;
var LOBES = 8;
var TENTACLES = 7;
var WAYPOINTS6 = [
  [38, 28],
  [66, 18],
  [96, 36],
  [128, 22],
  [146, 44],
  [116, 56],
  [84, 48],
  [52, 58]
];
var STRIPES = [12, -12, 9];
var COLOUR_NAMES14 = [
  "rim",
  "line",
  "bell",
  "bellHi",
  "bellLo",
  "inner",
  "spot",
  "arm",
  "armLo",
  "tentacle",
  "tentacleLo",
  "eye",
  "white",
  "blush",
  "mote"
];
var C9 = colourIndexes(COLOUR_NAMES14);
function buildPoses9({ mood, stage }) {
  const k = STAGE_SCALE[stage];
  const { x, y, vx } = roam(WAYPOINTS6, mood, FRAMES10);
  const tilt = smooth(vx.map((v) => clamp(v * 0.35, -0.3, 0.3)), 15);
  const blinks = blinkFrames(mood, [40, 120], FRAMES10);
  const pulses = cyclesFor(mood, PULSES);
  return Array.from({ length: FRAMES10 }, (_, i) => {
    const phase = TAU * pulses * i / FRAMES10;
    const squeeze = 0.5 - 0.5 * Math.cos(phase + 0.6 * Math.sin(phase));
    return {
      x: x[i],
      // Each squeeze pushes it up, then it sinks a little while relaxing.
      y: y[i] + 2.4 * k * Math.cos(phase - 0.9),
      squeeze,
      phase,
      drift: vx[i],
      tilt: tilt[i],
      blink: blinks.has(i)
    };
  });
}
function bellOutline(pose, k, lobes) {
  const rx = (18 - 3.5 * pose.squeeze) * k;
  const ry = (13 + 3 * pose.squeeze) * k;
  const cos = Math.cos(pose.tilt);
  const sin = Math.sin(pose.tilt);
  const turn = (x, y) => [
    ORIGIN5 + x * cos - y * sin,
    TOP2 + x * sin + y * cos
  ];
  const points = [];
  for (let n = 0; n <= 28; n++) {
    const a = Math.PI + n / 28 * Math.PI;
    points.push(turn(rx * Math.cos(a), ry * Math.sin(a)));
  }
  const steps = lobes * 4;
  for (let n = 1; n < steps; n++) {
    const f = n / steps;
    const x = rx - 2 * rx * f;
    const scallop = Math.abs(Math.sin(Math.PI * lobes * f));
    const ripple = 0.8 * k * Math.sin(pose.phase * 2 + f * TAU);
    points.push(turn(x, k + 2.6 * k * scallop + ripple));
  }
  return points;
}
function drawTentacles(canvas, pose, k, count) {
  const near = canvas.mask();
  const far = canvas.mask();
  const rx = (15 - 3 * pose.squeeze) * k;
  for (let t = 0; t < count; t++) {
    const f = t / (count - 1) - 0.5;
    const length = (30 + 6 * Math.abs(Math.sin(t * 1.7)) - 5 * pose.squeeze) * k;
    const points = [];
    for (let n = 0; n <= 14; n++) {
      const s = n / 14;
      const wave = s * 3.4 * k * Math.sin(pose.phase - 3.4 * s + t * 1.3);
      const trail = (-pose.drift * 7 * s * s + pose.tilt * -8 * s) * k;
      points.push([ORIGIN5 + f * 2 * rx * (1 - 0.25 * s) + wave + trail, TOP2 + 2 * k + s * length]);
    }
    (t % 2 === 0 ? near : far).addLine(points);
  }
  canvas.fill(far, C9.tentacleLo);
  canvas.fill(near, C9.tentacle);
}
function drawArms2(canvas, pose, k) {
  const arms = canvas.mask();
  const shade3 = canvas.mask();
  for (const [f, reach] of [
    [-0.42, 22],
    [0.4, 24],
    [0, 27]
  ]) {
    const length = (reach - 4 * pose.squeeze) * k;
    for (let n = 0; n <= 18; n++) {
      const s = n / 18;
      const wave = s * 2.2 * k * Math.sin(pose.phase - 2.6 * s + f * 6);
      const trail = (-pose.drift * 5 * s * s + pose.tilt * -6 * s) * k;
      const frill = 0.8 * k * Math.sin(n * 1.9 + pose.phase);
      const x = ORIGIN5 + f * 12 * k * (1 - 0.3 * s) + wave + trail + frill;
      const y = TOP2 + k + s * length;
      arms.addDisc(x, y, (2.5 - 1.7 * s) * k);
      if (n % 3 === 0) shade3.addDisc(x + 0.6, y, 0.9 * k);
    }
  }
  canvas.sticker(arms, C9.arm, C9.line);
  canvas.fill(shade3.and(arms), C9.armLo);
}
function drawBell(canvas, pose, traits, k) {
  const bell = canvas.mask().addPolygon(bellOutline(pose, k, traits.stage < 2 ? 6 : LOBES));
  canvas.sticker(bell, C9.bell, C9.line);
  canvas.fill(bell.minus(bell.moved(0, -Math.max(2, round(3 * k)))), C9.bellLo);
  canvas.fill(bell.minus(bell.moved(-1, 2)), C9.bellHi);
  const cos = Math.cos(pose.tilt);
  const sin = Math.sin(pose.tilt);
  const place2 = (x, y) => [
    round(ORIGIN5 + x * cos - y * sin),
    round(TOP2 + x * sin + y * cos)
  ];
  const wide = 1 - 0.18 * pose.squeeze;
  const inner = canvas.mask();
  const [ix, iy] = place2(0, (-8 - 2 * pose.squeeze) * k);
  inner.addDisc(ix, iy, 7.2 * wide * k);
  canvas.fill(inner.and(bell), C9.inner);
  const spots = canvas.mask();
  for (const dx of [-5.2, -1.8, 1.8, 5.2]) {
    const [sx, sy] = place2(dx * wide * k, (-10 - 2 * pose.squeeze + Math.abs(dx) * 0.5) * k);
    spots.addDisc(sx, sy, 1.5 * k);
  }
  canvas.fill(spots.and(bell), C9.spot);
  const stripes = canvas.mask();
  for (const across of STRIPES.slice(0, traits.marks)) {
    const [x0, y0] = place2(across * wide * k, -9.5 * k);
    const [x1, y1] = place2(across * wide * k, -4 * k);
    for (let thick = 0; thick < 2; thick++) {
      stripes.addLine([
        [x0 + thick, y0],
        [x1 + thick, y1]
      ]);
    }
  }
  canvas.fill(stripes.and(bell), C9.spot);
  const face = canvas.mask();
  const eye = (dx) => {
    const [ex, ey] = place2(dx * wide * k, -3.4 * k);
    if (pose.blink) {
      face.addPixel(ex - 1, ey + 1).addPixel(ex, ey + 1);
    } else {
      face.addPixel(ex - 1, ey).addPixel(ex, ey).addPixel(ex - 1, ey + 1).addPixel(ex, ey + 1);
    }
    return [ex, ey];
  };
  const [lx, ly] = eye(-6);
  const [rx, ry] = eye(6);
  canvas.fill(face, C9.eye);
  if (!pose.blink) {
    const glint = canvas.mask().addPixel(lx - 1, ly).addPixel(rx - 1, ry);
    canvas.fill(glint, C9.white);
  }
  const blush = canvas.mask();
  for (const dx of [-10, 10]) {
    const [bx, by] = place2(dx * wide * k, -1.4 * k);
    blush.addPixel(bx - 1, by).addPixel(bx, by).addPixel(bx + 1, by);
  }
  canvas.fill(blush.and(bell), C9.blush);
  const smile = canvas.mask();
  const [mx, my] = place2(0, -1.6 * k);
  smile.addPixel(mx - 2, my).addPixel(mx - 1, my + 1).addPixel(mx, my + 1).addPixel(mx + 1, my + 1).addPixel(mx + 2, my);
  canvas.fill(smile, C9.line);
}
function renderSprite7(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const canvas = new Canvas(LOCAL7, LOCAL7);
  drawTentacles(canvas, pose, k, traits.stage < 2 ? 5 : TENTACLES);
  drawArms2(canvas, pose, k);
  drawBell(canvas, pose, traits, k);
  canvas.strengthenEdges([[C9.line, C9.rim]]);
  return canvas;
}
function spriteOffset4(pose) {
  return [round(pose.x) - ORIGIN5, round(pose.y) - (TOP2 - 16)];
}
var prepare8 = perTraits((traits) => {
  const k = STAGE_SCALE[traits.stage];
  const poses = buildPoses9(traits);
  const motes = makeSparks(
    MOTES,
    FRAMES10,
    (birth) => {
      const pose = poses[birth];
      const [ox, oy] = spriteOffset4(pose);
      const side = birth % 2 === 0 ? -1 : 1;
      return [ORIGIN5 + ox + side * (8 + birth % 13) * k, TOP2 + oy + 2];
    },
    { life: [18, 40], vx: [-0.14, 0.14], vy: [0.12, 0.34] }
  );
  return { poses, motes };
});
function draw9(index, traits) {
  const { poses, motes } = prepare8(traits);
  const frame = new Canvas(WIDTH10, HEIGHT10);
  forEachSpark(motes, index, FRAMES10, (x, y) => {
    if (x >= MARGIN10 && x < WIDTH10 - MARGIN10 && y >= MARGIN10 && y < HEIGHT10 - MARGIN10) {
      frame.pixels[y * WIDTH10 + x] = C9.mote;
    }
  });
  const pose = poses[index];
  const [ox, oy] = spriteOffset4(pose);
  renderSprite7(pose, traits).stampOnto(frame, ox, oy, MARGIN10);
  return frame.pixels;
}
var jellyfish = defineCritter({
  id: "jellyfish",
  name: "Jellyfish",
  blurb: "Pulses gently across the frame, shedding little specks of glow.",
  alt: "Animated pixel art of a smiling jellyfish pulsing as it drifts around the frame, trailing long tentacles",
  width: WIDTH10,
  height: HEIGHT10,
  frames: FRAMES10,
  delayMs: 60,
  poster: 24,
  colourNames: COLOUR_NAMES14,
  bodyColour: "bell",
  accentColours: ["spot", "arm", "armLo", "tentacle", "tentacleLo", "mote"],
  fixedColours: ["eye", "white", "blush"],
  edgeColours: ["rim", "tentacle", "tentacleLo", "mote"],
  colourways: [
    {
      id: "lagoon",
      name: "Lagoon",
      colours: {
        rim: "#2a86b8",
        line: "#134a6e",
        bell: "#7fdcf5",
        bellHi: "#c8f4ff",
        bellLo: "#4fb8e0",
        inner: "#b5efff",
        spot: "#3fa0d8",
        arm: "#a8e8fa",
        armLo: "#6cc8ea",
        tentacle: "#2f9ed0",
        tentacleLo: "#2f86c0",
        eye: "#0e2a44",
        white: "#ffffff",
        blush: "#ff9db8",
        mote: "#35a4d8"
      }
    },
    {
      id: "orchid",
      name: "Orchid",
      colours: {
        rim: "#9a55c8",
        line: "#532878",
        bell: "#d6a8f7",
        bellHi: "#f0dcff",
        bellLo: "#b57ee6",
        inner: "#ecd2ff",
        spot: "#a05ad8",
        arm: "#e2c0fb",
        armLo: "#c592ee",
        tentacle: "#a25fd6",
        tentacleLo: "#8c4cc4",
        eye: "#2a1244",
        white: "#ffffff",
        blush: "#ff8fc0",
        mote: "#a866de"
      }
    },
    {
      id: "coral",
      name: "Coral",
      colours: {
        rim: "#d4603f",
        line: "#7a2f1c",
        bell: "#ffb199",
        bellHi: "#ffdccf",
        bellLo: "#f58c6f",
        inner: "#ffd4c4",
        spot: "#e8694a",
        arm: "#ffc8b6",
        armLo: "#fa9f85",
        tentacle: "#e0694a",
        tentacleLo: "#cf5a3d",
        eye: "#3a140a",
        white: "#ffffff",
        blush: "#f0607a",
        mote: "#e56f4f"
      }
    }
  ],
  draw: draw9
});

// src/critters/mushroom.ts
var WIDTH11 = 180;
var HEIGHT11 = 120;
var FRAMES11 = 200;
var MARGIN11 = 2;
var HOPS3 = 8;
var BREATHS3 = 7;
var SWAYS2 = 5;
var LOCAL8 = 90;
var ORIGIN6 = LOCAL8 / 2;
var CAP_WIDTH = 18;
var CAP_HEIGHT = 13;
var CAP_RIM = -3;
var STEM_TOP = -4;
var FEET2 = 13;
var AMBIENT_SPORES = 20;
var BURST_SPORES = 30;
var SPORE_DRAG = 0.93;
var CLOUD_FRAMES = 9;
var ANCHOR = [92, 66];
var HOLD_FROM = 94;
var HOLD_TO = 134;
var HOLD_EASE = 18;
var CROUCH3 = 98;
var LAUNCH = 108;
var PEAK = 114;
var LAND = 122;
var SETTLED = 132;
var BURST = 111;
var GLOW_FROM2 = 106;
var GLOW_TO = 128;
var WAYPOINTS7 = [
  [44, 56],
  [74, 38],
  [108, 50],
  [140, 40],
  [148, 70],
  [116, 80],
  [88, 62],
  [58, 80],
  [34, 70]
];
var SPOTS = [
  [-9, -8.5, 3.6, 2.8],
  [4, -11.5, 2.8, 2.2],
  [11, -6.5, 3.2, 2.4]
];
var MARKS5 = [
  [],
  [[-2, -6.5]],
  [
    [-2, -6.5],
    [-15, -5.5]
  ],
  [
    [-2, -6.5],
    [-15, -5.5],
    [16, -4.5]
  ]
];
var EYE_GAP3 = [1, 2, 2, 3];
var COLOUR_NAMES15 = [
  "rim",
  "line",
  "cap",
  "capHi",
  "capLo",
  "spot",
  "spotHi",
  "stem",
  "stemHi",
  "stemLo",
  "eye",
  "white",
  "blush",
  "mouth",
  "spore"
];
var C10 = colourIndexes(COLOUR_NAMES15);
var smoothstep3 = (t) => t * t * (3 - 2 * t);
var between = (i, from, to) => clamp((i - from) / (to - from), 0, 1);
function holdAt(i) {
  return smoothstep3(between(i, HOLD_FROM - HOLD_EASE, HOLD_FROM)) * (1 - smoothstep3(between(i, HOLD_TO, HOLD_TO + HOLD_EASE)));
}
function puffAt(i) {
  if (i < CROUCH3 || i >= SETTLED) return { tall: 1, lift: 0 };
  if (i < LAUNCH) return { tall: 1 - 0.22 * smoothstep3(between(i, CROUCH3, LAUNCH)), lift: 0 };
  if (i < PEAK) {
    const t2 = between(i, LAUNCH, PEAK);
    return { tall: 0.78 + 0.4 * smoothstep3(t2), lift: 1 - (1 - t2) ** 2 };
  }
  if (i < LAND) {
    const t2 = between(i, PEAK, LAND);
    return { tall: 1.18 - 0.3 * smoothstep3(t2), lift: 1 - t2 * t2 };
  }
  const t = between(i, LAND, SETTLED);
  return { tall: 1 - 0.12 * Math.cos(t * TAU * 1.5) * (1 - t), lift: 0 };
}
function buildPoses10({ mood, stage }) {
  const k = STAGE_SCALE[stage];
  const roamed = roam(WAYPOINTS7, mood, FRAMES11);
  const x = roamed.x.map((v, i) => v + (ANCHOR[0] - v) * holdAt(i));
  const y = roamed.y.map((v, i) => v + (ANCHOR[1] - v) * holdAt(i));
  const vx = x.map((_, i) => (x[(i + 1) % FRAMES11] - x[(i + FRAMES11 - 1) % FRAMES11]) / 2);
  const look = smooth(vx.map((v) => clamp(v * 2.4, -2 * k, 2 * k)), 13);
  const lean = smooth(vx.map((v) => clamp(v * 1.2, -2 * k, 2 * k)), 21);
  const blinks = blinkFrames(mood, [30, 62, 170], FRAMES11);
  const hops = cyclesFor(mood, HOPS3);
  const breaths = cyclesFor(mood, BREATHS3);
  const sways = cyclesFor(mood, SWAYS2);
  return Array.from({ length: FRAMES11 }, (_, i) => {
    const free = 1 - holdAt(i);
    const phase = hops * i / FRAMES11;
    const air = 4 * (phase % 1) * (1 - phase % 1);
    const puff = puffAt(i);
    return {
      x: x[i],
      y: y[i] - free * 6 * k * air - puff.lift * 7 * k + 0.9 * k * Math.sin(TAU * sways * i / FRAMES11),
      look: look[i],
      lean: lean[i],
      tall: (1 + free * (0.1 * (2 * Math.sqrt(air) - 1)) + 0.035 * Math.sin(TAU * breaths * i / FRAMES11)) * puff.tall,
      squeeze: i >= CROUCH3 + 2 && i < BURST,
      open: i >= LAUNCH && i < LAND,
      glow: i >= GLOW_FROM2 && i < GLOW_TO,
      blink: blinks.has(i),
      twinkle: i % 2 === 0
    };
  });
}
function addEllipse(mask, cx, cy, rx, ry) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) mask.addPixel(x, y);
    }
  }
}
function drawStem(canvas, pose, k) {
  const stem = canvas.mask();
  const base = FEET2 * k;
  const sx = 1 / Math.sqrt(pose.tall);
  const top = STEM_TOP * k;
  const bottom = 11 * k;
  for (let row = Math.floor(top * 0.5 - 12 * k); row <= base + 1; row++) {
    const y = base - (base - row) / pose.tall;
    if (y < top || y > bottom) continue;
    const t = (y - top) / (bottom - top);
    const round2 = Math.max(0, y - (bottom - 2.2 * k)) * 0.9;
    const half = ((6.6 + 1.8 * t * t) * k - round2) * sx;
    for (let x = Math.ceil(-half); x <= half; x++) stem.addPixel(ORIGIN6 + x, ORIGIN6 + row);
  }
  const feet = canvas.mask();
  for (const side of [-1, 1]) {
    addEllipse(feet, ORIGIN6 + side * 4.4 * k * sx, ORIGIN6 + base - 1.2 * k, Math.max(1.6, 2.6 * k) * sx, Math.max(1.3, 1.8 * k));
  }
  canvas.sticker(stem.add(feet), C10.stem, C10.line);
  canvas.fill(feet.minus(stem), C10.stemLo);
  canvas.fill(stem.minus(stem.moved(-2, 0)), C10.stemLo);
  canvas.fill(stem.minus(stem.moved(1, 1)), C10.stemHi);
  return stem;
}
function drawCap(canvas, pose, stem, k) {
  const cap = canvas.mask();
  const base = FEET2 * k;
  const sx = 1 / Math.sqrt(pose.tall);
  const rim = CAP_RIM * k;
  const height = CAP_HEIGHT * k;
  const width = CAP_WIDTH * k;
  const shift = round(pose.lean);
  for (let row = Math.floor(rim - height * 1.4); row <= rim + 2 * k + 1; row++) {
    const y = base - (base - row) / pose.tall;
    if (y > rim || rim - y > height) continue;
    const dome = Math.sqrt(Math.max(0, 1 - ((rim - y) / height) ** 2));
    const half = width * dome * sx;
    for (let x = Math.ceil(-half); x <= half; x++) {
      const across = Math.abs(x) / (width * sx);
      if (y <= rim - 2.4 * k * (1 - across * across)) cap.addPixel(ORIGIN6 + x + shift, ORIGIN6 + row);
    }
  }
  canvas.fill(stem.and(cap.moved(0, Math.max(2, round(3 * k)))), C10.stemLo);
  canvas.sticker(cap, C10.cap, C10.line);
  canvas.fill(cap.minus(cap.moved(-2, -2)), C10.capLo);
  canvas.fill(cap.minus(cap.moved(1, 2)), C10.capHi);
  canvas.fill(cap.minus(cap.moved(0, -2)), C10.capLo);
  return cap;
}
function drawSpots(canvas, pose, cap, k, marks) {
  const base = FEET2 * k;
  const sx = 1 / Math.sqrt(pose.tall);
  const shift = round(pose.lean);
  const spots = canvas.mask();
  const place2 = (across2, up2, rx, ry) => {
    const row = base - (base - up2 * k) * pose.tall;
    addEllipse(spots, ORIGIN6 + across2 * k * sx + shift, ORIGIN6 + row, Math.max(1.2, rx * k) * sx, Math.max(1, ry * k * pose.tall));
  };
  for (const [across2, up2, rx, ry] of SPOTS) place2(across2, up2, rx, ry);
  for (const [across2, up2] of MARKS5[marks]) place2(across2, up2, 1.1, 0.9);
  const inside2 = cap.minus(cap.grown().minus(cap)).minus(cap.minus(cap.moved(-1, -1))).minus(cap.minus(cap.moved(1, 1)));
  const visible = spots.and(inside2);
  if (pose.glow) {
    canvas.fill(visible.grown().and(cap).minus(visible), C10.spot);
    canvas.fill(visible, C10.spotHi);
  } else {
    canvas.fill(visible, C10.spot);
    canvas.fill(visible.minus(visible.moved(1, 1)), C10.spotHi);
  }
  const [across, up] = SPOTS[0];
  const twinkle = canvas.mask().addPixel(ORIGIN6 + round(across * k * sx) + shift, ORIGIN6 + round(base - (base - up * k) * pose.tall));
  canvas.fill(twinkle.and(visible), pose.twinkle === pose.glow ? C10.spot : C10.spotHi);
}
function drawFace4(canvas, pose, stem, k, stage) {
  const cx = ORIGIN6 + round(pose.look);
  const base = FEET2 * k;
  const cy = ORIGIN6 + round(base - (base - 2.4 * k) * pose.tall);
  const gap = EYE_GAP3[stage];
  const tall = stage === 0 ? 2 : 3;
  const eyes = canvas.mask();
  const glints = canvas.mask();
  for (const side of [-1, 1]) {
    const left = side < 0 ? cx - gap - 2 : cx + gap;
    if (pose.squeeze) {
      if (side < 0) eyes.addPixel(left, cy + 1).addPixel(left + 1, cy);
      else eyes.addPixel(left, cy).addPixel(left + 1, cy + 1);
      continue;
    }
    if (pose.blink) {
      eyes.addPixel(left, cy + 1).addPixel(left + 1, cy + 1);
      continue;
    }
    for (let y = 0; y < tall; y++) {
      eyes.addPixel(left, cy + y).addPixel(left + 1, cy + y);
    }
    glints.addPixel(left, cy);
  }
  canvas.fill(eyes.and(stem), C10.eye);
  canvas.fill(glints.and(stem), C10.white);
  const blush = canvas.mask();
  for (const side of [-1, 1]) {
    const bx = side < 0 ? cx - gap - 4 : cx + gap + 3;
    blush.addPixel(bx, cy + tall).addPixel(bx + 1, cy + tall);
  }
  if (stage > 0) canvas.fill(blush.and(stem), C10.blush);
  const mouth = canvas.mask();
  const my = cy + tall + (stage === 0 ? 1 : 2);
  if (pose.open) {
    mouth.addPixel(cx - 1, my).addPixel(cx, my).addPixel(cx - 1, my + 1).addPixel(cx, my + 1);
    canvas.fill(mouth.and(stem), C10.mouth);
  } else if (stage > 0) {
    mouth.addPixel(cx - 1, my).addPixel(cx, my + 1).addPixel(cx + 1, my);
    canvas.fill(mouth.and(stem), C10.mouth);
  } else {
    mouth.addPixel(cx, my);
    canvas.fill(mouth.and(stem), C10.mouth);
  }
}
function renderSprite8(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const canvas = new Canvas(LOCAL8, LOCAL8);
  const stem = drawStem(canvas, pose, k);
  drawFace4(canvas, pose, stem, k, traits.stage);
  const cap = drawCap(canvas, pose, stem, k);
  drawSpots(canvas, pose, cap, k, traits.marks);
  canvas.strengthenEdges([[C10.line, C10.rim]]);
  return canvas;
}
function spriteOffset5(pose) {
  return [round(pose.x) - ORIGIN6, round(pose.y) - ORIGIN6];
}
function makeBurst(poses, k) {
  return Array.from({ length: BURST_SPORES }, (_, n) => {
    const birth = BURST + n % 3;
    const pose = poses[birth];
    const angle = -Math.PI * (0.04 + 0.92 * (n * 0.618034 % 1));
    const speed = (0.7 + 1.9 * (n * 7 % 11) / 10) * k;
    return {
      birth,
      life: 36 + round(scatter(n + 1, 0.56984) * 28),
      x: pose.x + Math.cos(angle) * 4 * k,
      y: pose.y - 14 * k + Math.sin(angle) * 3 * k,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed
    };
  });
}
function burstAt(spore, age) {
  const travelled = (1 - SPORE_DRAG ** age) / (1 - SPORE_DRAG);
  return [round(spore.x + spore.vx * travelled), round(spore.y + spore.vy * travelled + 0.012 * age * age)];
}
var prepare9 = perTraits((traits) => {
  const k = STAGE_SCALE[traits.stage];
  const poses = buildPoses10(traits);
  const ambient = makeSparks(
    AMBIENT_SPORES,
    FRAMES11,
    (birth) => {
      const pose = poses[birth];
      const side = birth % 2 === 0 ? -1 : 1;
      return [pose.x + side * (3 + birth % 9) * k, pose.y - 14 * k];
    },
    { life: [22, 40], vx: [-0.2, 0.2], vy: [-0.5, -0.2] }
  );
  return { poses, ambient, burst: makeBurst(poses, k) };
});
function draw10(index, traits) {
  const { poses, ambient, burst } = prepare9(traits);
  const frame = new Canvas(WIDTH11, HEIGHT11);
  const put = (x, y) => {
    if (x >= MARGIN11 && x < WIDTH11 - MARGIN11 && y >= MARGIN11 && y < HEIGHT11 - MARGIN11) frame.pixels[y * WIDTH11 + x] = C10.spore;
  };
  forEachSpark(ambient, index, FRAMES11, (x, y, age) => {
    put(x, y);
    if (age < 0.5) put(x, y - 1);
  });
  for (const spore of burst) {
    const age = (index - spore.birth + FRAMES11) % FRAMES11;
    if (age >= spore.life) continue;
    const [x, y] = burstAt(spore, age);
    put(x, y);
    if (age < spore.life * 0.5) {
      put(x - 1, y);
      put(x + 1, y);
      put(x, y - 1);
      put(x, y + 1);
    }
  }
  const since = index - BURST;
  if (since >= 0 && since < CLOUD_FRAMES) {
    const k = STAGE_SCALE[traits.stage];
    const { x, y } = poses[BURST];
    const radius = (3 + since * 0.9) * k + 1;
    for (let dy = -Math.ceil(radius); dy <= Math.ceil(radius); dy++) {
      for (let dx = -Math.ceil(radius * 1.5); dx <= Math.ceil(radius * 1.5); dx++) {
        if ((dx / 1.5) ** 2 + dy ** 2 <= radius * radius && (dx + dy + since) % 2 === 0) {
          put(round(x) + dx, round(y - 14 * k) + dy);
        }
      }
    }
  }
  const pose = poses[index];
  const [ox, oy] = spriteOffset5(pose);
  renderSprite8(pose, traits).stampOnto(frame, ox, oy, MARGIN11);
  return frame.pixels;
}
var mushroom = defineCritter({
  id: "mushroom",
  name: "Mushroom",
  blurb: "Hops about, and once a loop stops to puff out a cloud of sparkly spores.",
  alt: "Animated pixel art of a mushroom with a spotted cap hopping around the frame, then stopping to puff out a cloud of sparkly spores",
  width: WIDTH11,
  height: HEIGHT11,
  frames: FRAMES11,
  delayMs: 60,
  poster: 118,
  colourNames: COLOUR_NAMES15,
  bodyColour: "cap",
  accentColours: ["spot", "spotHi", "spore"],
  fixedColours: ["stem", "stemHi", "stemLo", "eye", "white", "blush", "mouth"],
  edgeColours: ["rim", "spore"],
  colourways: [
    {
      id: "umber",
      name: "Umber",
      colours: {
        rim: "#8f5a33",
        line: "#4a2a16",
        cap: "#a8683a",
        capHi: "#c68850",
        capLo: "#7c4826",
        spot: "#f1dfbb",
        spotHi: "#fff7e4",
        stem: "#efe1ca",
        stemHi: "#fcf6ea",
        stemLo: "#d4be9f",
        eye: "#2d1b10",
        white: "#ffffff",
        blush: "#f0a08a",
        mouth: "#7a4330",
        spore: "#cf9a55"
      }
    },
    {
      id: "glowcap",
      name: "Glowcap",
      colours: {
        rim: "#2a9e92",
        line: "#0f2a3a",
        cap: "#245770",
        capHi: "#32798f",
        capLo: "#173d52",
        spot: "#4cecd0",
        spotHi: "#dffff8",
        stem: "#d3e8ea",
        stemHi: "#effafa",
        stemLo: "#a9c8cd",
        eye: "#10283a",
        white: "#ffffff",
        blush: "#8fe0d6",
        mouth: "#2c6070",
        spore: "#2fc2ab"
      }
    },
    {
      id: "amethyst",
      name: "Amethyst",
      colours: {
        rim: "#7a58b3",
        line: "#35205a",
        cap: "#8059b8",
        capHi: "#9e7cd2",
        capLo: "#5c3d90",
        spot: "#f6dcff",
        spotHi: "#ffffff",
        stem: "#f1e6ee",
        stemHi: "#fdf8fb",
        stemLo: "#d6c3d3",
        eye: "#2a1844",
        white: "#ffffff",
        blush: "#f2a3bf",
        mouth: "#6e3f78",
        spore: "#b98be6"
      }
    }
  ],
  draw: draw10
});

// src/critters/penguin.ts
var WIDTH12 = 180;
var HEIGHT12 = 120;
var FRAMES12 = 200;
var MARGIN12 = 2;
var STEPS2 = 18;
var LOCAL9 = 96;
var ORIGIN_X3 = LOCAL9 / 2;
var GROUND3 = 72;
var ROCK = 0.13;
var CHEER_START = 116;
var CHEER_END = 146;
var HOPS4 = 2;
var CHEER_FLAPS = 4;
var GAIT = { resting: 0.45, steady: 1, lively: 1 };
var SWING = { resting: 0.5, steady: 1, lively: 1.8 };
var HOP_HEIGHT = { resting: 0, steady: 6, lively: 8 };
var SNOW = { resting: 24, steady: 44, lively: 64 };
var KICK_OUT = 11;
var WAYPOINTS8 = [
  [46, 84],
  [72, 70],
  [104, 76],
  [134, 68],
  [140, 90],
  [110, 100],
  [84, 92],
  [56, 100]
];
var BODY_MID = -16;
var BODY_RX = 13;
var BODY_RY = 18;
var HEAD_Y = -36;
var HEAD_R = 10.5;
var BELLY_Y = -13;
var BELLY_RX = 9.5;
var BELLY_RY = 13.5;
var SHOULDER3 = [10.5, -26];
var FLIPPER_LENGTH = 15;
var FLIPPER_WIDTH = 3.3;
var EYE_Y = -38;
var BEAK_Y = -32.5;
var EYE_GAP4 = [3, 4, 4, 5];
var FACE_SLIDE = [0, 0, 0.6, 0.6];
var MARKS6 = [
  [],
  [[0, -17]],
  [
    [-4, -19],
    [4, -19]
  ],
  [
    [-4.5, -20],
    [4.5, -20],
    [0, -12]
  ]
];
var COLOUR_NAMES16 = [
  "rim",
  "line",
  "body",
  "bodyHi",
  "bodyLo",
  "belly",
  "bellyLo",
  "eye",
  "white",
  "beak",
  "beakLo",
  "blush",
  "snow"
];
var C11 = colourIndexes(COLOUR_NAMES16);
function cheerAt(mood, i) {
  if (mood === "resting" || i < CHEER_START || i > CHEER_END) return 0;
  return clamp(Math.min(i - CHEER_START, CHEER_END - i) / 4, 0, 1);
}
function sample2(values, at) {
  const n = values.length;
  const low = Math.floor(at);
  const f = at - low;
  return values[(low % n + n) % n] * (1 - f) + values[((low + 1) % n + n) % n] * f;
}
function walkPath(mood, cheer) {
  const path = roam(WAYPOINTS8, mood, FRAMES12);
  const rate = cheer.map((c) => 1 - c);
  const total = rate.reduce((sum2, v) => sum2 + v, 0);
  const progress = new Float64Array(FRAMES12);
  let sum = 0;
  for (let i = 0; i < FRAMES12; i++) {
    progress[i] = sum * FRAMES12 / total;
    sum += rate[i];
  }
  const x = progress.map((p) => sample2(path.x, p));
  const y = progress.map((p) => sample2(path.y, p));
  const vx = new Float64Array(FRAMES12);
  const vy = new Float64Array(FRAMES12);
  for (let i = 0; i < FRAMES12; i++) {
    const next = (i + 1) % FRAMES12;
    const previous = (i - 1 + FRAMES12) % FRAMES12;
    vx[i] = (x[next] - x[previous]) / 2;
    vy[i] = (y[next] - y[previous]) / 2;
  }
  return { x, y, vx, vy };
}
function buildPoses11({ mood }) {
  const cheers = Float64Array.from({ length: FRAMES12 }, (_, i) => cheerAt(mood, i));
  const { x, y, vx, vy } = walkPath(mood, cheers);
  const step2 = cumulativePhase(
    vx.map((v, i) => 0.25 + Math.hypot(v, vy[i])),
    cyclesFor(mood, STEPS2)
  );
  const look = smooth(vx.map((v) => clamp(v * 3, -2, 2)), 13);
  const blinks = blinkFrames(mood, [24, 70, 168], FRAMES12);
  const span = CHEER_END - CHEER_START;
  const hops = cyclesFor(mood, HOPS4);
  const flaps = cyclesFor(mood, CHEER_FLAPS);
  const gait = GAIT[mood];
  const swing = SWING[mood];
  return Array.from({ length: FRAMES12 }, (_, i) => {
    const cheer = cheers[i];
    const walk = 1 - cheer;
    const s = Math.sin(step2[i]);
    const into = (i - CHEER_START) / span;
    const hop = cheer > 0 ? HOP_HEIGHT[mood] * cheer * Math.abs(Math.sin(Math.PI * hops * into)) : 0;
    const raised = 1.75 + 0.3 * Math.sin(TAU * flaps * into);
    const balance = Math.cos(step2[i]);
    const flipper = (side) => (0.34 + (0.12 * side * s + 0.16 * balance) * swing) * walk + raised * cheer;
    return {
      x: x[i],
      y: y[i],
      rock: ROCK * gait * s * walk,
      bob: 1.2 * gait * Math.abs(s) * walk,
      hop,
      lift: [2.5 * gait * Math.max(0, s) * walk, 2.5 * gait * Math.max(0, -s) * walk],
      flap: [flipper(-1), flipper(1)],
      look: look[i],
      blink: blinks.has(i),
      travel: [vx[i], vy[i]],
      walking: cheer === 0
    };
  });
}
function placementOf2(pose, k) {
  return {
    k,
    cos: Math.cos(pose.rock),
    sin: Math.sin(pose.rock),
    px: ORIGIN_X3,
    py: GROUND3 - (pose.bob + pose.hop) * k
  };
}
function toBody2(at, x, y) {
  const dx = x - at.px;
  const dy = y - at.py;
  return [(dx * at.cos + dy * at.sin) / at.k, (-dx * at.sin + dy * at.cos) / at.k];
}
function toSprite2(at, u, v) {
  const su = u * at.k;
  const sv = v * at.k;
  return [at.px + su * at.cos - sv * at.sin, at.py + su * at.sin + sv * at.cos];
}
function shapeMask(canvas, at, inside2) {
  const mask = canvas.mask();
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const [u, v] = toBody2(at, x, y);
      if (inside2(u, v)) mask.addPixel(x, y);
    }
  }
  return mask;
}
function insideBody(u, v) {
  if (u * u + (v - HEAD_Y) ** 2 <= HEAD_R * HEAD_R) return true;
  if (v > 0) return false;
  const t = (v - BODY_MID) / BODY_RY;
  if (Math.abs(t) > 1) return false;
  return Math.abs(u) <= BODY_RX * Math.sqrt(1 - t * t) * (1 + 0.1 * t);
}
function insideBelly(u, v) {
  return (u / BELLY_RX) ** 2 + ((v - BELLY_Y) / BELLY_RY) ** 2 <= 1;
}
function insideFlipper(side, angle) {
  const du = side * Math.sin(angle);
  const dv = Math.cos(angle);
  const half = FLIPPER_LENGTH / 2;
  return (u, v) => {
    const ru = u - side * SHOULDER3[0];
    const rv = v - SHOULDER3[1];
    const along = ru * du + rv * dv;
    const across = -ru * dv + rv * du;
    return ((along - half) / half) ** 2 + (across / FLIPPER_WIDTH) ** 2 <= 1;
  };
}
function drawFlippers(canvas, pose, at) {
  for (const [n, side] of [-1, 1].entries()) {
    const flipper = shapeMask(canvas, at, insideFlipper(side, pose.flap[n]));
    canvas.sticker(flipper, C11.body, C11.line);
    canvas.fill(flipper.minus(flipper.moved(-1, -1)), C11.bodyLo);
  }
}
function drawBody6(canvas, at) {
  const body = shapeMask(canvas, at, insideBody);
  canvas.sticker(body, C11.body, C11.line);
  canvas.fill(body.minus(body.moved(-2, -2)), C11.bodyLo);
  canvas.fill(body.minus(body.moved(1, 2)), C11.bodyHi);
  const belly = shapeMask(canvas, at, insideBelly).and(body);
  canvas.fill(belly, C11.belly);
  canvas.fill(belly.minus(body.moved(-2, -2)), C11.bellyLo);
  return { body, belly };
}
function drawFeet(canvas, pose, k) {
  for (const [n, side] of [-1, 1].entries()) {
    const foot = canvas.mask();
    const cx = ORIGIN_X3 + side * 5 * k;
    const cy = GROUND3 + (1 - pose.hop - pose.lift[n]) * k;
    for (let y = Math.floor(cy - 3); y <= cy + 3; y++) {
      for (let x = Math.floor(cx - 6); x <= cx + 6; x++) {
        if (((x - cx) / (4.5 * k)) ** 2 + ((y - cy) / Math.max(1.5, 2.2 * k)) ** 2 <= 1) foot.addPixel(x, y);
      }
    }
    canvas.sticker(foot, C11.beak, C11.line);
    canvas.fill(foot.minus(foot.moved(0, -1)), C11.beakLo);
  }
}
function drawFace5(canvas, pose, at, body, stage) {
  const slide = pose.look * FACE_SLIDE[stage];
  const [ex, ey] = toSprite2(at, slide, EYE_Y);
  const cx = round(ex);
  const top = round(ey) - 2;
  const gap = EYE_GAP4[stage];
  const rings = canvas.mask();
  const pupils = canvas.mask();
  const glance = pose.look > 1 ? 1 : pose.look < -1 ? -1 : 0;
  for (const side of [-1, 1]) {
    const left = cx + side * gap - 2;
    if (pose.blink) {
      rings.addPixel(left, top + 2).addPixel(left + 1, top + 1).addPixel(left + 2, top + 1).addPixel(left + 3, top + 2);
      continue;
    }
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const corner = (y === 0 || y === 3) && (x === 0 || x === 3);
        if (!corner) rings.addPixel(left + x, top + y);
      }
    }
    for (let y = 1; y < 3; y++) for (let x = 1; x < 3; x++) pupils.addPixel(left + x + glance, top + y);
  }
  canvas.fill(rings.and(body), C11.white);
  canvas.fill(pupils.and(body), C11.eye);
  const blush = canvas.mask();
  for (const side of [-1, 1]) {
    const bx2 = side < 0 ? cx - gap - 1 : cx + gap;
    blush.addPixel(bx2, top + 4).addPixel(bx2 + side, top + 4);
  }
  canvas.fill(blush.and(body), C11.blush);
  const [bx, by] = toSprite2(at, slide, BEAK_Y);
  const beakX = round(bx);
  const beakY = Math.max(round(by), top + 4);
  const wide = stage >= 2 ? 2 : 1;
  const beak = canvas.mask();
  const tip = canvas.mask();
  for (let x = -wide; x <= wide; x++) beak.addPixel(beakX + x, beakY);
  for (let x = 1 - wide; x <= wide - 1; x++) beak.addPixel(beakX + x, beakY + 1);
  tip.addPixel(beakX, beakY + wide);
  canvas.fill(beak.and(body), C11.beak);
  canvas.fill(tip.and(body), C11.beakLo);
}
function drawMarks4(canvas, at, belly, marks) {
  const spots = canvas.mask();
  for (const [u, v] of MARKS6[marks]) {
    const [sx, sy] = toSprite2(at, u, v);
    const x = round(sx + 0.5);
    const y = round(sy + 0.5);
    spots.addPixel(x, y).addPixel(x - 1, y).addPixel(x, y - 1).addPixel(x - 1, y - 1);
  }
  canvas.fill(spots.and(belly), C11.body);
}
function renderSprite9(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const at = placementOf2(pose, k);
  const canvas = new Canvas(LOCAL9, LOCAL9);
  drawFlippers(canvas, pose, at);
  const { body, belly } = drawBody6(canvas, at);
  drawMarks4(canvas, at, belly, traits.marks);
  drawFace5(canvas, pose, at, body, traits.stage);
  drawFeet(canvas, pose, k);
  canvas.strengthenEdges([[C11.line, C11.rim]]);
  return canvas;
}
function kickSnow(poses, { mood, stage }) {
  const k = STAGE_SCALE[stage];
  const across = (birth) => {
    const [vx, vy] = poses[birth].travel;
    return vx / (Math.hypot(vx, vy) || 1);
  };
  const side = (birth) => Math.abs(across(birth)) > 0.3 ? -Math.sign(across(birth)) : birth % 2 === 0 ? -1 : 1;
  const sparks = makeSparks(
    SNOW[mood],
    FRAMES12,
    (birth) => {
      const pose = poses[birth];
      return [pose.x + side(birth) * KICK_OUT * k, pose.y + 1];
    },
    { life: [12, 22], vx: [0.15, 0.5], vy: [-0.25, -0.05] }
  );
  return sparks.filter((spark) => poses[spark.birth].walking).map((spark) => ({ ...spark, vx: side(spark.birth) * spark.vx * Math.max(0.4, Math.abs(across(spark.birth))) }));
}
function drawSnow(frame, snow, index) {
  const inside2 = ([px, py]) => px >= MARGIN12 && px < WIDTH12 - MARGIN12 && py >= MARGIN12 && py < HEIGHT12 - MARGIN12;
  forEachSpark(snow, index, FRAMES12, (x, y, age) => {
    if (age >= 0.6) {
      if (inside2([x, y])) frame.pixels[y * WIDTH12 + x] = C11.snow;
      return;
    }
    const arms = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1]
    ];
    if (!arms.every(inside2)) return;
    for (const [px, py] of arms) frame.pixels[py * WIDTH12 + px] = C11.snow;
    frame.pixels[y * WIDTH12 + x] = C11.white;
  });
}
var prepare10 = perTraits((traits) => {
  const poses = buildPoses11(traits);
  return { poses, snow: kickSnow(poses, traits) };
});
function draw11(index, traits) {
  const { poses, snow } = prepare10(traits);
  const pose = poses[index];
  const frame = new Canvas(WIDTH12, HEIGHT12);
  drawSnow(frame, snow, index);
  renderSprite9(pose, traits).stampOnto(frame, round(pose.x) - ORIGIN_X3, round(pose.y) - GROUND3, MARGIN12);
  return frame.pixels;
}
var penguin = defineCritter({
  id: "penguin",
  name: "Penguin",
  blurb: "Waddles about on the ice kicking up snow, and stops once a loop to hop and cheer. Resting, it just shuffles and blinks.",
  alt: "Animated pixel art of a round penguin waddling around the frame, rocking from foot to foot and kicking up snow, then stopping to hop on the spot with its flippers up",
  width: WIDTH12,
  height: HEIGHT12,
  frames: FRAMES12,
  delayMs: 60,
  poster: 12,
  colourNames: COLOUR_NAMES16,
  bodyColour: "body",
  accentColours: ["beak", "beakLo"],
  fixedColours: ["belly", "bellyLo", "eye", "white", "blush", "snow"],
  edgeColours: ["rim", "snow"],
  colourways: [
    {
      id: "tuxedo",
      name: "Tuxedo",
      colours: {
        rim: "#6b7894",
        line: "#10141d",
        body: "#263247",
        bodyHi: "#3c4c68",
        bodyLo: "#1a2333",
        belly: "#f4f6fa",
        bellyLo: "#cfd6e2",
        eye: "#10141d",
        white: "#ffffff",
        beak: "#f6c445",
        beakLo: "#d08a1f",
        blush: "#f49ab0",
        snow: "#8fb3d9"
      }
    },
    {
      id: "ice",
      name: "Ice",
      colours: {
        rim: "#5a86c2",
        line: "#0e1f3d",
        body: "#2d5a8f",
        bodyHi: "#4a7fbd",
        bodyLo: "#1f4170",
        belly: "#e8f8ff",
        bellyLo: "#b5dcef",
        eye: "#0e1f3d",
        white: "#ffffff",
        beak: "#62d4ea",
        beakLo: "#2a9fbf",
        blush: "#f4a6c0",
        snow: "#7fb0dc"
      }
    },
    {
      id: "gentoo",
      name: "Gentoo",
      colours: {
        rim: "#7a7a8c",
        line: "#15151c",
        body: "#383844",
        bodyHi: "#51515f",
        bodyLo: "#25252e",
        belly: "#fbfbf8",
        bellyLo: "#d9d9d2",
        eye: "#15151c",
        white: "#ffffff",
        beak: "#ff7a2f",
        beakLo: "#d4521a",
        blush: "#f79a8a",
        snow: "#9fb4c8"
      }
    }
  ],
  draw: draw11
});

// src/critters/pikachu.ts
var PIKACHU = {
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
...nnn....`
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
...yyy......yyy...`
    }
  ]
};
var RAICHU = {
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
.......nnn`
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
...nnnnn.......nnnnn..`
    }
  ]
};
var COLOUR_NAMES17 = [...SHARED_COLOURS, "yellow", "tip", "cheek", "brown", "orange", "cream"];
var fixed6 = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff", tip: "#2a2230" };
var pikachu = defineKanto({
  id: "pikachu",
  name: "Pikachu",
  blurb: "Pikachu, then Raichu. Walks about with sparking cheeks and calls down a Thunderbolt once a loop.",
  alt: "Animated pixel art of Pikachu walking back and forth with sparking cheeks and calling down a Thunderbolt",
  effect: "electric",
  stages: [PIKACHU, PIKACHU, PIKACHU, RAICHU],
  colourNames: COLOUR_NAMES17,
  key: { y: "yellow", k: "tip", r: "cheek", n: "brown", a: "orange", c: "cream" },
  poster: 80,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed6, energy: "#d89a00", mark: "#b8508a", yellow: "#f8d030", cheek: "#e83838", brown: "#8a5a28", orange: "#f08830", cream: "#f8e0a0" }
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed6, energy: "#d89a00", mark: "#3a8fd8", yellow: "#f8b830", cheek: "#e83838", brown: "#6a4020", orange: "#e8a040", cream: "#f8e8b8" }
    }
  ]
});

// src/critters/robot.ts
var WIDTH13 = 180;
var HEIGHT13 = 120;
var FRAMES13 = 200;
var MARGIN13 = 2;
var BOBS3 = 6;
var SWAY_CYCLES2 = 3;
var GLOW_CYCLES = 5;
var JET_CYCLES = 20;
var ARM_CYCLES = 6;
var PINGS = 3;
var SPARKS = 34;
var LOCAL10 = 90;
var ORIGIN7 = LOCAL10 / 2;
var BEEP_START = 104;
var BEEP_END = 130;
var WAYPOINTS9 = [
  [40, 66],
  [70, 48],
  [104, 62],
  [138, 46],
  [146, 74],
  [112, 80],
  [90, 62],
  [60, 78],
  [34, 72]
];
var MARKS7 = [[], [0], [-3, 3], [-4, 0, 4]];
var EYE_GAP5 = [2, 3, 3, 4];
var EYE_WIDTH2 = [1, 2, 2, 2];
var EYE_HEIGHT2 = [2, 3, 3, 4];
var SMALL_HEART = ["XX.XX", "XXXXX", ".XXX.", "..X.."];
var BIG_HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
var COLOUR_NAMES18 = [
  "rim",
  "line",
  "body",
  "bodyHi",
  "bodyLo",
  "steel",
  "steelLo",
  "screen",
  "eye",
  "white",
  "heart",
  "glow",
  "glowHi"
];
var C12 = colourIndexes(COLOUR_NAMES18);
function buildPoses12({ mood, stage }) {
  const k = STAGE_SCALE[stage];
  const { x, y, vx } = roam(WAYPOINTS9, mood, FRAMES13);
  const look = smooth(vx.map((v) => clamp(v * 3.4, -3 * k, 3 * k)), 13);
  const lean = smooth(vx.map((v) => clamp(v * 1.8, -2 * k, 2 * k)), 21);
  const blinks = blinkFrames(mood, [30, 60, 170], FRAMES13);
  const bobs = cyclesFor(mood, BOBS3);
  const sway = cyclesFor(mood, SWAY_CYCLES2);
  const glow = cyclesFor(mood, GLOW_CYCLES);
  const jet = cyclesFor(mood, JET_CYCLES);
  const arm = cyclesFor(mood, ARM_CYCLES);
  return Array.from({ length: FRAMES13 }, (_, i) => {
    const beeping = i >= BEEP_START && i <= BEEP_END;
    const progress = beeping ? (i - BEEP_START) / (BEEP_END - BEEP_START) : 0;
    const hop = beeping ? 5 * k * Math.sin(Math.PI * progress) : 0;
    return {
      x: x[i],
      y: y[i] + 2.4 * k * Math.sin(TAU * bobs * i / FRAMES13) - hop,
      look: look[i],
      lean: lean[i],
      wiggle: beeping ? 1.5 * k * Math.sin(TAU * PINGS * progress) : 0,
      sway: 1.6 * k * Math.sin(TAU * sway * i / FRAMES13),
      beep: beeping ? clamp(Math.min(i - BEEP_START, BEEP_END - i) / 4, 0, 1) : 0,
      ping: beeping ? progress * PINGS % 1 : -1,
      jet: TAU * jet * i / FRAMES13,
      flicker: i % 2 === 0 ? 0 : 1,
      arm: TAU * arm * i / FRAMES13,
      lit: beeping || Math.sin(TAU * glow * i / FRAMES13) > 0,
      blink: blinks.has(i)
    };
  });
}
function roundRect(mask, x0, y0, x1, y1, radius) {
  for (let y = y0; y < y1; y++) {
    const fromEdge = Math.min(y - y0, y1 - 1 - y);
    const inset = fromEdge >= radius ? 0 : round(radius - Math.sqrt(radius * radius - (radius - fromEdge - 0.5) ** 2));
    for (let x = x0 + inset; x < x1 - inset; x++) mask.addPixel(x, y);
  }
  return mask;
}
function shade2(canvas, shape, low, high) {
  canvas.fill(shape.minus(shape.moved(-2, -2)), low);
  canvas.fill(shape.minus(shape.moved(1, 2)), high);
}
function renderSprite10(pose, traits) {
  const { stage, marks } = traits;
  const k = STAGE_SCALE[stage];
  const s = (v) => round(v * k);
  const canvas = new Canvas(LOCAL10, LOCAL10);
  const headX = ORIGIN7 + round(pose.lean / 2) + round(pose.wiggle);
  const baseX = ORIGIN7 - round(pose.lean / 2);
  const box2 = (centre, half, top, bottom, radius2) => roundRect(canvas.mask(), centre - s(half), ORIGIN7 + s(top), centre + s(half), ORIGIN7 + s(bottom), Math.max(1, s(radius2)));
  const padBottom = ORIGIN7 + s(19);
  const flameLength = Math.max(2, round((3 + 1.5 * Math.sin(pose.jet)) * k));
  const flame = canvas.mask();
  const core = canvas.mask();
  for (let row = 0; row < flameLength; row++) {
    const half = Math.round(s(3) * (1 - row / flameLength));
    for (let x = -half; x <= half; x++) flame.addPixel(baseX + x, padBottom + 1 + row);
    if (row < flameLength - 1 && (row > 0 || pose.flicker === 0)) core.addPixel(baseX, padBottom + 1 + row);
  }
  canvas.fill(flame, C12.glow);
  canvas.fill(core, C12.glowHi);
  const pad = box2(baseX, 7, 16, 19, 1.5);
  canvas.sticker(pad, C12.steel, C12.line);
  canvas.fill(pad.minus(pad.moved(0, -1)), C12.steelLo);
  const body = box2(baseX, 9, 2, 16, 4);
  canvas.sticker(body, C12.body, C12.line);
  shade2(canvas, body, C12.bodyLo, C12.bodyHi);
  const panel = box2(baseX, 5, 6, 13, 1);
  canvas.fill(panel, C12.steel);
  canvas.fill(panel.minus(panel.moved(0, -1)), C12.steelLo);
  const lights = canvas.mask();
  const lightSize = stage < 2 ? 1 : 2;
  for (const dx of MARKS7[marks]) {
    const x = baseX + s(dx) - (lightSize === 2 ? 1 : 0);
    const y = ORIGIN7 + s(9) - (lightSize === 2 ? 1 : 0);
    for (let n = 0; n < lightSize; n++) for (let m = 0; m < lightSize; m++) lights.addPixel(x + n, y + m);
  }
  canvas.fill(lights, C12.glow);
  const arms = canvas.mask();
  for (const side of [-1, 1]) {
    const shoulderX = baseX + side * s(10);
    const shoulderY = ORIGIN7 + s(6);
    const swing = 1.3 * k * Math.sin(pose.arm + (side > 0 ? Math.PI : 0));
    const handX = baseX + side * s(13.5 + 4 * pose.beep);
    const handY = ORIGIN7 + s(14) + round(swing) - round(9 * k * pose.beep);
    const steps = 8;
    for (let n = 0; n <= steps; n++) {
      const t = n / steps;
      arms.addDisc(shoulderX + (handX - shoulderX) * t, shoulderY + (handY - shoulderY) * t, Math.max(1.2, 2.1 * k));
    }
  }
  canvas.sticker(arms, C12.steel, C12.line);
  canvas.fill(arms.minus(arms.moved(-1, -1)), C12.steelLo);
  const ears = canvas.mask();
  for (const side of [-1, 1]) {
    ears.add(
      roundRect(
        canvas.mask(),
        side > 0 ? headX + s(13) : headX - s(16),
        ORIGIN7 + s(-11),
        side > 0 ? headX + s(16) : headX - s(13),
        ORIGIN7 + s(-4),
        1
      )
    );
  }
  canvas.sticker(ears, C12.steel, C12.line);
  canvas.fill(ears.minus(ears.moved(-1, 0)), C12.steelLo);
  const head = box2(headX, 14, -17, 3, 5);
  canvas.sticker(head, C12.body, C12.line);
  shade2(canvas, head, C12.bodyLo, C12.bodyHi);
  const screen = box2(headX, 10, -13, -1, 2);
  canvas.fill(screen, C12.screen);
  drawFace6(canvas, pose, headX, s, stage);
  const tipX = headX + round(pose.sway);
  const tipY = ORIGIN7 + s(-25);
  const stalk = canvas.mask().addLine([
    [headX, ORIGIN7 + s(-17)],
    [tipX, tipY]
  ]);
  canvas.sticker(stalk, C12.steel, C12.line);
  const radius = Math.max(1.6, 2.8 * k) + pose.beep * k;
  const tip = canvas.mask().addDisc(tipX, tipY, radius);
  canvas.sticker(tip, C12.glow, C12.line);
  if (pose.lit) canvas.fill(canvas.mask().addDisc(tipX, tipY, Math.max(0.9, 1.1 * k)), C12.glowHi);
  if (pose.ping >= 0) {
    const ring = canvas.mask();
    const reach = radius + 2 + 3.5 * k * pose.ping;
    for (let n = 0; n < 8; n++) {
      const angle = Math.PI * n / 4;
      ring.addPixel(tipX + round(Math.cos(angle) * reach), tipY + round(Math.sin(angle) * reach));
    }
    canvas.fill(ring, C12.glow);
  }
  canvas.strengthenEdges([[C12.line, C12.rim]]);
  return canvas;
}
function drawFace6(canvas, pose, headX, s, stage) {
  const cx = headX + round(pose.look);
  const top = ORIGIN7 + s(-9);
  const width = EYE_WIDTH2[stage];
  const height = EYE_HEIGHT2[stage];
  const gap = EYE_GAP5[stage];
  if (pose.beep > 0.5) {
    const art = stage < 2 ? SMALL_HEART : BIG_HEART;
    const heart = canvas.mask();
    const glint = canvas.mask();
    art.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === "X") heart.addPixel(headX - (row.length >> 1) + x, top - 1 + y);
      }
    });
    glint.addPixel(headX - (art[0].length >> 1) + 1, top);
    canvas.fill(heart, C12.heart);
    canvas.fill(glint, C12.white);
    return;
  }
  const eyes = canvas.mask();
  const glints = canvas.mask();
  for (const side of [-1, 1]) {
    const left = side < 0 ? cx - gap - width + 1 : cx + gap;
    if (pose.blink) {
      for (let x = 0; x < width; x++) eyes.addPixel(left + x, top + (height >> 1));
      continue;
    }
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) eyes.addPixel(left + x, top + y);
    if (stage >= 2) glints.addPixel(left, top);
  }
  canvas.fill(eyes, C12.eye);
  canvas.fill(glints, C12.white);
  if (stage >= 1) {
    const mouth = canvas.mask();
    const y = top + height + (stage < 2 ? 1 : 2);
    if (stage < 2) {
      for (let x = -1; x <= 1; x++) mouth.addPixel(cx + x, y);
    } else {
      mouth.addPixel(cx - 2, y - 1).addPixel(cx - 1, y).addPixel(cx, y).addPixel(cx + 1, y).addPixel(cx + 2, y - 1);
    }
    canvas.fill(mouth, C12.eye);
  }
}
function spriteOffset6(pose) {
  return [round(pose.x) - ORIGIN7, round(pose.y) - ORIGIN7];
}
var prepare11 = perTraits((traits) => {
  const k = STAGE_SCALE[traits.stage];
  const poses = buildPoses12(traits);
  const sparks = makeSparks(
    SPARKS,
    FRAMES13,
    (birth) => {
      const pose = poses[birth];
      return [pose.x + (birth % 5 - 2) * k, pose.y + 24 * k];
    },
    { life: [8, 16], vx: [-0.12, 0.12], vy: [0.3, 0.6] }
  );
  return { poses, sparks };
});
function draw12(index, traits) {
  const { poses, sparks } = prepare11(traits);
  const frame = new Canvas(WIDTH13, HEIGHT13);
  forEachSpark(sparks, index, FRAMES13, (x, y, age) => {
    const dots = age < 0.5 ? [[x, y], [x, y + 1]] : [[x, y]];
    for (const [px, py] of dots) {
      if (px >= MARGIN13 && px < WIDTH13 - MARGIN13 && py >= MARGIN13 && py < HEIGHT13 - MARGIN13) {
        frame.pixels[py * WIDTH13 + px] = C12.glow;
      }
    }
  });
  const pose = poses[index];
  const [ox, oy] = spriteOffset6(pose);
  renderSprite10(pose, traits).stampOnto(frame, ox, oy, MARGIN13);
  return frame.pixels;
}
var robot = defineCritter({
  id: "robot",
  name: "Little robot",
  blurb: "Hovers about, and stops once a loop to beep and show a heart.",
  alt: "Animated pixel art of a little hovering robot with a screen for a face, drifting around the frame and stopping to beep and show a heart",
  width: WIDTH13,
  height: HEIGHT13,
  frames: FRAMES13,
  delayMs: 60,
  poster: 12,
  colourNames: COLOUR_NAMES18,
  bodyColour: "body",
  accentColours: ["glow", "glowHi"],
  fixedColours: ["steel", "steelLo", "screen", "eye", "white", "heart"],
  edgeColours: ["rim", "glow"],
  colourways: [
    {
      id: "cobalt",
      name: "Cobalt",
      colours: {
        rim: "#4d6ad0",
        line: "#26346e",
        body: "#7ea6ff",
        bodyHi: "#b9d0ff",
        bodyLo: "#5379d9",
        steel: "#c9d0dc",
        steelLo: "#8d97ab",
        screen: "#141c2e",
        eye: "#7dffe3",
        white: "#ffffff",
        heart: "#ff6b9a",
        glow: "#f58a2a",
        glowHi: "#ffe3a8"
      }
    },
    {
      id: "copper",
      name: "Copper",
      colours: {
        rim: "#bf6234",
        line: "#6e3320",
        body: "#f2a074",
        bodyHi: "#ffd2b4",
        bodyLo: "#d77548",
        steel: "#d6d2cc",
        steelLo: "#9b948b",
        screen: "#1f1a1c",
        eye: "#fff27a",
        white: "#ffffff",
        heart: "#ff6b9a",
        glow: "#1fb5a8",
        glowHi: "#b8fff2"
      }
    },
    {
      id: "lemon",
      name: "Lemon",
      colours: {
        rim: "#b08a14",
        line: "#6b5410",
        body: "#ffd84a",
        bodyHi: "#fff0a0",
        bodyLo: "#e5ad22",
        steel: "#cfd3d8",
        steelLo: "#8f959e",
        screen: "#1c1a2e",
        eye: "#ff9ee6",
        white: "#ffffff",
        heart: "#ff6b9a",
        glow: "#8a63e8",
        glowHi: "#ddd0ff"
      }
    }
  ],
  draw: draw12
});

// src/critters/squirtle.ts
var SQUIRTLE = {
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
....www.`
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
..hhhhh.....`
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
.www...ww.....`
    }
  ]
};
var WARTORTLE = {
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
....iiiii.`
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
..hhhhhhh.....`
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
.vvvv...vvv.....`
    }
  ]
};
var BLASTOISE = {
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
..hhhhhhhhhh......`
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
.GG...`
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
..vvvv.......vvvv.`
    }
  ]
};
var COLOUR_NAMES19 = [...SHARED_COLOURS, "light", "blue", "shell", "shellLo", "belly", "fur", "furLo", "cannon"];
var fixed7 = { rim: "#6a5a78", line: "#2a2230", eye: "#1a1420", white: "#ffffff", flash: "#ffffff" };
var squirtle = defineKanto({
  id: "squirtle",
  name: "Squirtle",
  blurb: "Squirtle, then Wartortle, then Blastoise. Blows bubbles as it walks, and once a loop fires a Water Gun.",
  alt: "Animated pixel art of Blastoise walking back and forth blowing bubbles and firing a Water Gun from its cannon",
  effect: "water",
  stages: [SQUIRTLE, SQUIRTLE, WARTORTLE, BLASTOISE],
  colourNames: COLOUR_NAMES19,
  key: { w: "light", v: "blue", h: "shell", H: "shellLo", q: "belly", i: "fur", x: "furLo", G: "cannon" },
  poster: 80,
  colourways: [
    {
      id: "classic",
      name: "Classic",
      colours: { ...fixed7, energy: "#3a8fd8", mark: "#e8602a", light: "#78c0e8", blue: "#4898c8", shell: "#c89850", shellLo: "#8a6030", belly: "#f8f0d0", fur: "#e0f0ff", furLo: "#b8c0d0", cannon: "#7888a0" }
    },
    {
      id: "shiny",
      name: "Shiny",
      colours: { ...fixed7, energy: "#3a8fd8", mark: "#d86a9a", light: "#90d8e8", blue: "#7078c8", shell: "#e0a040", shellLo: "#a06820", belly: "#f8f0d0", fur: "#f0e8ff", furLo: "#c8b8d8", cannon: "#9098a8" }
    }
  ]
});

// src/critters/turkey.ts
var WIDTH14 = 180;
var HEIGHT14 = 120;
var FRAMES14 = 200;
var MARGIN14 = 2;
var STEPS3 = 16;
var LOCAL11 = 96;
var ORIGIN_X4 = LOCAL11 / 2;
var GROUND4 = 74;
var ROCK2 = 0.08;
var GOBBLE_START = 108;
var GOBBLE_END = 140;
var GOBBLES = 3;
var GAIT2 = { resting: 0.45, steady: 1, lively: 1 };
var LEAVES = { resting: 40, steady: 44, lively: 56 };
var WAYPOINTS10 = [
  [48, 84],
  [74, 70],
  [106, 76],
  [132, 68],
  [138, 88],
  [110, 98],
  [84, 90],
  [58, 98]
];
var BODY_MID2 = -14;
var BODY_RX2 = 13.5;
var BODY_RY2 = 13;
var HEAD_Y2 = -28;
var HEAD_R2 = 8.2;
var EYE_Y2 = -29.5;
var BEAK_Y2 = -25.5;
var EYE_GAP6 = [3, 3.5, 4, 4.5];
var FACE_SLIDE2 = [0, 0, 0.6, 0.7];
var FEATHERS = 7;
var MARKS8 = [
  [],
  [[0, -14]],
  [
    [-4, -15],
    [4, -15]
  ],
  [
    [-4.5, -16],
    [4.5, -16],
    [0, -11]
  ]
];
var COLOUR_NAMES20 = [
  "rim",
  "line",
  "body",
  "bodyHi",
  "bodyLo",
  "tail",
  "tailHi",
  "tailTip",
  "eye",
  "white",
  "beak",
  "beakLo",
  "wattle",
  "blush",
  "leaf"
];
var C13 = colourIndexes(COLOUR_NAMES20);
function gobbleAt(mood, i) {
  if (mood === "resting" || i < GOBBLE_START || i > GOBBLE_END) return 0;
  return clamp(Math.min(i - GOBBLE_START, GOBBLE_END - i) / 4, 0, 1);
}
function sample3(values, at) {
  const n = values.length;
  const low = Math.floor(at);
  const f = at - low;
  return values[(low % n + n) % n] * (1 - f) + values[((low + 1) % n + n) % n] * f;
}
function walkPath2(mood, gobble) {
  const path = roam(WAYPOINTS10, mood, FRAMES14);
  const rate = gobble.map((g) => 1 - g);
  const total = rate.reduce((sum2, v) => sum2 + v, 0);
  const progress = new Float64Array(FRAMES14);
  let sum = 0;
  for (let i = 0; i < FRAMES14; i++) {
    progress[i] = sum * FRAMES14 / total;
    sum += rate[i];
  }
  const x = progress.map((p) => sample3(path.x, p));
  const y = progress.map((p) => sample3(path.y, p));
  const vx = new Float64Array(FRAMES14);
  const vy = new Float64Array(FRAMES14);
  for (let i = 0; i < FRAMES14; i++) {
    const next = (i + 1) % FRAMES14;
    const previous = (i - 1 + FRAMES14) % FRAMES14;
    vx[i] = (x[next] - x[previous]) / 2;
    vy[i] = (y[next] - y[previous]) / 2;
  }
  return { x, y, vx, vy };
}
function buildPoses13({ mood }) {
  const gobbles = Float64Array.from({ length: FRAMES14 }, (_, i) => gobbleAt(mood, i));
  const { x, y, vx, vy } = walkPath2(mood, gobbles);
  const step2 = cumulativePhase(
    vx.map((v, i) => 0.25 + Math.hypot(v, vy[i])),
    cyclesFor(mood, STEPS3)
  );
  const look = smooth(vx.map((v) => clamp(v * 3, -2, 2)), 13);
  const blinks = blinkFrames(mood, [28, 76, 166], FRAMES14);
  const span = GOBBLE_END - GOBBLE_START;
  const trills = cyclesFor(mood, GOBBLES);
  const sways = cyclesFor(mood, 12);
  const gait = GAIT2[mood];
  return Array.from({ length: FRAMES14 }, (_, i) => {
    const gobble = gobbles[i];
    const walk = 1 - gobble;
    const s = Math.sin(step2[i]);
    const into = (i - GOBBLE_START) / span;
    const trill = gobble > 0 ? gobble * Math.sin(TAU * trills * into) : 0;
    const wingBase = 0.16 + 0.14 * gobble;
    const wingBeat = 0.1 * gait * s * walk + 0.16 * trill;
    return {
      x: x[i],
      y: y[i],
      rock: ROCK2 * gait * s * walk,
      bob: 1.1 * gait * Math.abs(s) * walk + 1.2 * Math.abs(trill),
      gobble,
      trill,
      sway: Math.sin(TAU * sways * i / FRAMES14),
      lift: [2.4 * gait * Math.max(0, s) * walk, 2.4 * gait * Math.max(0, -s) * walk],
      flap: [wingBase + wingBeat, wingBase - wingBeat],
      look: look[i],
      blink: blinks.has(i),
      travel: [vx[i], vy[i]],
      walking: gobble === 0
    };
  });
}
function placementOf3(pose, k) {
  return {
    k,
    cos: Math.cos(pose.rock),
    sin: Math.sin(pose.rock),
    px: ORIGIN_X4,
    py: GROUND4 - pose.bob * k
  };
}
function toBody3(at, x, y) {
  const dx = x - at.px;
  const dy = y - at.py;
  return [(dx * at.cos + dy * at.sin) / at.k, (-dx * at.sin + dy * at.cos) / at.k];
}
function toSprite3(at, u, v) {
  const su = u * at.k;
  const sv = v * at.k;
  return [at.px + su * at.cos - sv * at.sin, at.py + su * at.sin + sv * at.cos];
}
function shapeMask2(canvas, at, inside2) {
  const mask = canvas.mask();
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const [u, v] = toBody3(at, x, y);
      if (inside2(u, v)) mask.addPixel(x, y);
    }
  }
  return mask;
}
function addCapsule(mask, x0, y0, x1, y1, radius) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    mask.addDisc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radius);
  }
}
function drawTailFan(canvas, at, pose) {
  const k = at.k;
  const fan = canvas.mask();
  const hi = canvas.mask();
  const tip = canvas.mask();
  const spread = 1.05 + 0.18 * pose.gobble + 0.12 * pose.sway;
  const pivotV = -15;
  const reach = 21 + 2.5 * pose.gobble;
  const width = 4.2 * k;
  for (let f = 0; f < FEATHERS; f++) {
    const angle = -spread + 2 * spread * f / (FEATHERS - 1);
    const dirX = Math.sin(angle);
    const dirY = -Math.cos(angle);
    const [bx, by] = toSprite3(at, dirX * 8, pivotV + dirY * 8);
    const [tx, ty] = toSprite3(at, dirX * reach, pivotV + dirY * reach);
    const [mx, my] = toSprite3(at, dirX * (reach - 3.5), pivotV + dirY * (reach - 3.5));
    const [ix, iy] = toSprite3(at, dirX * (reach - 6.5), pivotV + dirY * (reach - 6.5));
    addCapsule(fan, bx, by, tx, ty, width);
    tip.addDisc(tx, ty, width * 0.92);
    hi.addDisc(mx, my, width * 0.78);
    hi.addDisc(ix, iy, width * 0.65);
  }
  canvas.sticker(fan, C13.tail, C13.line);
  canvas.fill(hi.and(fan), C13.tailHi);
  canvas.fill(tip.and(fan), C13.tailTip);
}
function insideBody2(u, v, puff) {
  if (u * u + (v - HEAD_Y2) ** 2 <= HEAD_R2 * HEAD_R2) return true;
  if (v > -2) return false;
  const rx = BODY_RX2 * (1 + 0.08 * puff);
  const t = (v - BODY_MID2) / BODY_RY2;
  if (Math.abs(t) > 1) return false;
  return Math.abs(u) <= rx * Math.sqrt(1 - t * t) * (1 + 0.12 * t);
}
function drawFeet2(canvas, pose, k) {
  const feet = canvas.mask();
  for (const [side, lift] of [
    [-1, pose.lift[0]],
    [1, pose.lift[1]]
  ]) {
    const fx = ORIGIN_X4 + side * 6 * k;
    const fy = GROUND4 - lift * k;
    addCapsule(feet, fx, fy - 4 * k, fx, fy, 1.4 * k);
    addCapsule(feet, fx - 2.4 * k, fy, fx + 2.4 * k, fy, 1.3 * k);
  }
  canvas.sticker(feet, C13.beak, C13.line);
  canvas.fill(feet.minus(feet.moved(0, -1)), C13.beakLo);
}
function drawWings2(canvas, at, pose) {
  const wings = canvas.mask();
  const k = at.k;
  for (const [side, angle] of [
    [-1, pose.flap[0]],
    [1, pose.flap[1]]
  ]) {
    const sx = side * 11.5;
    const sy = -19;
    const ex = sx + side * (Math.sin(angle) * 9 + 2);
    const ey = sy + Math.cos(angle) * 9;
    const [x0, y0] = toSprite3(at, sx, sy);
    const [x1, y1] = toSprite3(at, ex, ey);
    addCapsule(wings, x0, y0, x1, y1, 3.3 * k);
  }
  canvas.sticker(wings, C13.bodyLo, C13.line);
}
function drawMarks5(canvas, at, marks) {
  const spots = canvas.mask();
  for (const [u, v] of MARKS8[marks]) {
    const [x, y] = toSprite3(at, u, v);
    spots.addDisc(x, y, Math.max(1.2, 1.8 * at.k));
  }
  canvas.fill(spots, C13.tailHi);
}
function drawFace7(canvas, at, pose, stage) {
  const k = at.k;
  const slide = pose.look * FACE_SLIDE2[stage];
  const [fx, fy] = toSprite3(at, slide, EYE_Y2);
  const cx = round(fx);
  const cy = round(fy);
  const gap = EYE_GAP6[stage];
  const eyes = canvas.mask();
  const glints = canvas.mask();
  const tall = pose.gobble > 0.5 ? 4 : 3;
  for (const side of [-1, 1]) {
    const ex = round(cx + side * gap);
    if (pose.blink) {
      eyes.addPixel(ex - 1, cy + 1).addPixel(ex, cy + 1).addPixel(ex + 1, cy + 1);
      continue;
    }
    for (let dy = 0; dy < tall; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dy === tall - 1 && dx !== 0) continue;
        eyes.addPixel(ex + dx, cy + dy);
      }
    }
    glints.addPixel(ex - 1, cy);
  }
  canvas.fill(eyes, C13.eye);
  canvas.fill(glints, C13.white);
  const blush = canvas.mask();
  for (const side of [-1, 1]) {
    const bx2 = round(cx + side * (gap + (stage < 2 ? 2 : 3)));
    blush.addPixel(bx2 - 1, cy + 3).addPixel(bx2, cy + 3).addPixel(bx2 + 1, cy + 3);
  }
  canvas.fill(blush, C13.blush);
  const [bx, by] = toSprite3(at, slide, BEAK_Y2);
  const wattle = canvas.mask();
  const sway = pose.trill * 1.4 * k;
  addCapsule(wattle, bx + 1.5 * k, by + 1 * k, bx + 2 * k + sway, by + 5.2 * k, 1.5 * k);
  wattle.addDisc(bx + 0.5 * k + sway * 0.5, by - 1.5 * k, 1.3 * k);
  canvas.sticker(wattle, C13.wattle, C13.line);
  const beak = canvas.mask();
  const open = pose.gobble > 0.4 ? 1 : 0;
  addCapsule(beak, bx - 2 * k, by, bx + 2 * k, by, 1.4 * k);
  beak.addDisc(bx, by + 1.4 * k + open, 1.1 * k);
  canvas.sticker(beak, C13.beak, C13.line);
  canvas.fill(beak.minus(beak.moved(0, -1)), C13.beakLo);
}
function renderSprite11(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const at = placementOf3(pose, k);
  const canvas = new Canvas(LOCAL11, LOCAL11);
  drawTailFan(canvas, at, pose);
  drawFeet2(canvas, pose, k);
  const body = shapeMask2(canvas, at, (u, v) => insideBody2(u, v, pose.gobble));
  canvas.sticker(body, C13.body, C13.line);
  canvas.fill(body.minus(body.moved(-2, -2)), C13.bodyLo);
  canvas.fill(body.minus(body.moved(1, 2)), C13.bodyHi);
  drawMarks5(canvas, at, traits.marks);
  drawWings2(canvas, at, pose);
  drawFace7(canvas, at, pose, traits.stage);
  canvas.strengthenEdges([[C13.line, C13.rim]]);
  return canvas;
}
function kickLeaves(poses, { mood, stage }) {
  const k = STAGE_SCALE[stage];
  return makeSparks(
    LEAVES[mood],
    FRAMES14,
    (birth) => {
      const pose = poses[birth];
      if (!pose.walking) return [-100, -100];
      const [vx, vy] = pose.travel;
      const speed = Math.hypot(vx, vy);
      const side = birth % 2 === 0 ? -1 : 1;
      const out = side * 6 * k;
      if (speed < 0.05) return [pose.x + out, pose.y - 2 * k];
      return [pose.x + out - vx / speed * 4 * k, pose.y - 2 * k - vy / speed * 2 * k];
    },
    { life: [18, 30], vx: [-0.45, 0.45], vy: [-0.85, -0.35] }
  );
}
function drawLeaves(frame, leaves, index) {
  forEachSpark(leaves, index, FRAMES14, (x, y, age) => {
    const px = round(x);
    const py = round(y);
    if (px < MARGIN14 || px >= WIDTH14 - MARGIN14 || py < MARGIN14 || py >= HEIGHT14 - MARGIN14) return;
    frame.pixels[py * WIDTH14 + px] = C13.leaf;
    if (age < 0.5 && px + 1 < WIDTH14 - MARGIN14) {
      frame.pixels[py * WIDTH14 + px + 1] = C13.leaf;
    }
  });
}
var prepare12 = perTraits((traits) => {
  const poses = buildPoses13(traits);
  return { poses, leaves: kickLeaves(poses, traits) };
});
function draw13(index, traits) {
  const { poses, leaves } = prepare12(traits);
  const pose = poses[index];
  const frame = new Canvas(WIDTH14, HEIGHT14);
  drawLeaves(frame, leaves, index);
  renderSprite11(pose, traits).stampOnto(frame, round(pose.x) - ORIGIN_X4, round(pose.y) - GROUND4, MARGIN14);
  return frame.pixels;
}
var turkey = defineCritter({
  id: "turkey",
  name: "Turkey",
  blurb: "Struts about fanning its tail feathers, kicking up autumn leaves, and pauses once a loop to puff up and gobble.",
  alt: "Animated pixel art of a plump turkey strutting around the frame, fanning its tail feathers and pausing to puff up and gobble",
  width: WIDTH14,
  height: HEIGHT14,
  frames: FRAMES14,
  delayMs: 60,
  poster: 12,
  colourNames: COLOUR_NAMES20,
  bodyColour: "body",
  accentColours: ["tail", "tailHi", "tailTip"],
  fixedColours: ["eye", "white", "beak", "beakLo", "wattle", "blush", "leaf"],
  edgeColours: ["rim", "leaf"],
  colourways: [
    {
      id: "autumn",
      name: "Autumn",
      colours: {
        rim: "#9c6449",
        line: "#2b160c",
        body: "#8b4a2b",
        bodyHi: "#aa623d",
        bodyLo: "#66321a",
        tail: "#d97724",
        tailHi: "#f4a640",
        tailTip: "#b83227",
        eye: "#1e0f08",
        white: "#ffffff",
        beak: "#f0b429",
        beakLo: "#c28412",
        wattle: "#d93829",
        blush: "#f49080",
        leaf: "#d4802a"
      }
    },
    {
      id: "heritage",
      name: "Heritage",
      colours: {
        rim: "#7d6e82",
        line: "#1b141e",
        body: "#4a3f4d",
        bodyHi: "#66586b",
        bodyLo: "#332a36",
        tail: "#c47c38",
        tailHi: "#e8ad58",
        tailTip: "#2f8a82",
        eye: "#140e17",
        white: "#ffffff",
        beak: "#eab338",
        beakLo: "#bd8318",
        wattle: "#cc3333",
        blush: "#e88b98",
        leaf: "#c96c3b"
      }
    },
    {
      id: "harvest",
      name: "Harvest",
      colours: {
        rim: "#946373",
        line: "#241118",
        body: "#6b3b4b",
        bodyHi: "#8a5265",
        bodyLo: "#4d2633",
        tail: "#d98a2b",
        tailHi: "#f5c156",
        tailTip: "#558c5a",
        eye: "#1a0b10",
        white: "#ffffff",
        beak: "#f2bc42",
        beakLo: "#c48b1b",
        wattle: "#e04038",
        blush: "#f5949e",
        leaf: "#cf8b30"
      }
    }
  ],
  draw: draw13
});

// src/critters/turtle.ts
var WIDTH15 = 180;
var HEIGHT15 = 120;
var FRAMES15 = 200;
var MARGIN15 = 2;
var BUBBLES3 = 20;
var LOCAL12 = 80;
var ORIGIN8 = LOCAL12 / 2;
var SHELL_RX = 17;
var SHELL_RY = 12;
var PLASTRON = 3;
var STRIDE2 = 9;
var TAIL_WAGS = 7;
var DUCK_START = 92;
var DUCK_END = 102;
var POP_START = 114;
var POP_END = 121;
var HOP_END = 130;
var HAPPY_START = 117;
var HAPPY_END = 150;
var STILL_FROM = 96;
var STILL_TO = 130;
var STILL_EASE = 8;
var WAYPOINTS11 = [
  [58, 70],
  [78, 46],
  [108, 40],
  [130, 58],
  [116, 84],
  [84, 88]
];
var MARKS9 = [
  [],
  [[0, -7]],
  [
    [-6, -4],
    [6, -4]
  ],
  [
    [-9, -4],
    [0, -8],
    [9, -4]
  ]
];
var PLATES = [
  [-12, -8],
  [0, -8],
  [12, -8],
  [-18, -2.5],
  [-6, -2.5],
  [6, -2.5],
  [18, -2.5]
];
var COLOUR_NAMES21 = [
  "rim",
  "line",
  "shell",
  "shellHi",
  "shellLo",
  "scute",
  "scuteHi",
  "plastron",
  "plastronLo",
  "skin",
  "skinHi",
  "skinLo",
  "eye",
  "white",
  "blush",
  "mouth",
  "bubble"
];
var C14 = colourIndexes(COLOUR_NAMES21);
var ease = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
function tuck(i) {
  if (i < POP_START) return ease((i - DUCK_START) / (DUCK_END - DUCK_START));
  return 1 - ease((i - POP_START) / (POP_END - POP_START));
}
function headOut(i) {
  const tucked = tuck(i);
  const overshoot = i >= POP_START ? 0.16 * Math.sin(Math.PI * clamp((i - POP_START) / (HOP_END - POP_START), 0, 1)) : 0;
  return 1 - tucked + overshoot * (1 - tucked);
}
function pace() {
  const rate = new Float64Array(FRAMES15);
  for (let i = 0; i < FRAMES15; i++) {
    const into = ease((i - STILL_FROM) / STILL_EASE);
    const out = ease((STILL_TO - i) / STILL_EASE);
    rate[i] = 1 - Math.min(into, out);
  }
  return rate;
}
function sample4(values, at) {
  const n = values.length;
  const low = Math.floor(at);
  const f = at - low;
  return values[(low % n + n) % n] * (1 - f) + values[((low + 1) % n + n) % n] * f;
}
function buildPoses14({ mood }) {
  const path = roam(WAYPOINTS11, mood, FRAMES15);
  const rate = pace();
  const total = rate.reduce((sum2, v) => sum2 + v, 0);
  const progress = new Float64Array(FRAMES15);
  let sum = 0;
  for (let i = 0; i < FRAMES15; i++) {
    progress[i] = sum * FRAMES15 / total;
    sum += rate[i];
  }
  const x = progress.map((p) => sample4(path.x, p));
  const y = progress.map((p) => sample4(path.y, p));
  const vx = new Float64Array(FRAMES15);
  const speed = new Float64Array(FRAMES15);
  for (let i = 0; i < FRAMES15; i++) {
    const next = (i + 1) % FRAMES15;
    const previous = (i - 1 + FRAMES15) % FRAMES15;
    vx[i] = (x[next] - x[previous]) / 2;
    speed[i] = Math.hypot(x[next] - x[i], y[next] - y[i]);
  }
  const heading = smooth(vx, 9);
  const facing = new Array(FRAMES15);
  const first = heading.findIndex((v) => Math.abs(v) > 0.05);
  let face = heading[first] > 0 ? 1 : -1;
  for (let n = 0; n < FRAMES15; n++) {
    const i = (first + n) % FRAMES15;
    if (Math.abs(heading[i]) > 0.05) face = heading[i] > 0 ? 1 : -1;
    facing[i] = face;
  }
  const distance = speed.reduce((s, v) => s + v, 0);
  const steps = Math.max(1, round(distance / STRIDE2));
  const step2 = cumulativePhase(speed, steps);
  const blinks = blinkFrames(mood, [30, 64, 168], FRAMES15);
  const wags = cyclesFor(mood, TAIL_WAGS);
  return Array.from({ length: FRAMES15 }, (_, i) => {
    const hop = i >= POP_START && i <= HOP_END ? Math.sin(Math.PI * (i - POP_START) / (HOP_END - POP_START)) : 0;
    const tremble = tuck(i) > 0.95 ? [0, 1, 0, -1][i % 4] : 0;
    return {
      x: x[i] + tremble,
      y: y[i] - 5 * hop,
      facing: facing[i],
      out: headOut(i),
      legs: 1 - ease((tuck(i) - 0.15) / 0.6),
      step: step2[i],
      wag: TAU * wags * i / FRAMES15,
      happy: i >= HAPPY_START && i <= HAPPY_END,
      blink: blinks.has(i) && tuck(i) === 0
    };
  });
}
function shellMasks(canvas, k) {
  const dome = canvas.mask();
  const plastron = canvas.mask();
  const rx = SHELL_RX * k;
  const ry = Math.max(4, round(SHELL_RY * k));
  const base = Math.max(2, round(PLASTRON * k));
  for (let y = -ry; y < 0; y++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5) / ry) ** 2)) + 0.5);
    for (let x = -half; x <= half; x++) dome.addPixel(ORIGIN8 + x, ORIGIN8 + y);
  }
  for (let row = 0; row < base; row++) {
    const half = Math.floor(rx - 1.5 - (row === base - 1 ? 2 : 0));
    for (let x = -half; x <= half; x++) plastron.addPixel(ORIGIN8 + x, ORIGIN8 + row);
  }
  return { dome, plastron };
}
function drawShell2(canvas, k) {
  const { dome, plastron } = shellMasks(canvas, k);
  const whole = canvas.mask().add(dome).add(plastron);
  canvas.sticker(whole, C14.shell, C14.line);
  const plates = canvas.mask();
  const seams = canvas.mask();
  const spread = Math.max(k, 0.8);
  const centres = PLATES.map(([dx, dy]) => [ORIGIN8 + dx * spread, ORIGIN8 + dy * k]);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (!dome.bits[y * canvas.width + x]) continue;
      let best = Infinity;
      let next = Infinity;
      for (const [cx, cy] of centres) {
        const d = Math.hypot(x - cx, y - cy);
        if (d < best) {
          next = best;
          best = d;
        } else if (d < next) next = d;
      }
      if (next - best < (k < 0.7 ? 0.9 : 1.3)) seams.addPixel(x, y);
      else plates.addPixel(x, y);
    }
  }
  const inner = dome.moved(1, 0).and(dome.moved(-1, 0)).and(dome.moved(0, 1)).and(dome.moved(0, -1));
  const rim = dome.minus(inner);
  canvas.fill(plates.and(inner), C14.scute);
  canvas.fill(seams.and(inner), C14.shellLo);
  canvas.fill(plates.and(inner).minus(plates.moved(1, 1)), C14.scuteHi);
  canvas.fill(rim, C14.shell);
  canvas.fill(dome.minus(dome.moved(1, 2)), C14.shellHi);
  canvas.fill(plastron, C14.plastron);
  canvas.fill(plastron.minus(plastron.moved(0, -1)), C14.plastronLo);
  canvas.fill(plastron.minus(plastron.moved(0, 1)), C14.shellLo);
  return dome;
}
function drawStuds(canvas, k, marks) {
  const studs = canvas.mask();
  for (const [dx, dy] of MARKS9[marks]) {
    const x = ORIGIN8 + round(dx * k);
    const y = ORIGIN8 + round(dy * k);
    studs.addPixel(x, y).addPixel(x - 1, y).addPixel(x + 1, y);
    if (k >= 0.7) studs.addPixel(x, y - 1).addPixel(x, y + 1);
  }
  canvas.fill(studs, C14.white);
}
function drawLegs2(canvas, pose, k, near) {
  if (pose.legs < 0.2) return;
  const legs = canvas.mask();
  const radius = Math.max(1.5, 2.6 * k);
  for (const front of [1, -1]) {
    const hipX = (near ? 11 : 7) * k * front;
    const phase = pose.step + (near === (front === 1) ? 0 : Math.PI);
    const swing = 3.5 * k * Math.sin(phase);
    const lift = 1.7 * k * Math.max(0, Math.cos(phase));
    const reach = (5.6 * k - lift) * pose.legs;
    const hipY = -1.5 * k;
    for (let n = 0; n <= 4; n++) {
      const s = n / 4;
      legs.addDisc(ORIGIN8 + hipX + swing * s, ORIGIN8 + hipY + reach * s + 0.5, radius * (1 - 0.15 * s));
    }
  }
  canvas.sticker(legs, near ? C14.skin : C14.skinLo, C14.line);
  if (near) canvas.fill(legs.minus(legs.moved(0, 1)), C14.skinHi);
}
function drawTail3(canvas, pose, k) {
  const tail = canvas.mask();
  const wag = 1.4 * k * Math.sin(pose.wag) * pose.legs;
  const reach = (6 + 1.5 * pose.legs) * k;
  tail.addPolygon([
    [ORIGIN8 - 13 * k, ORIGIN8 - 3 * k],
    [ORIGIN8 - 13 * k - reach, ORIGIN8 - 0.5 * k + wag],
    [ORIGIN8 - 13 * k, ORIGIN8 + 1.5 * k]
  ]);
  canvas.sticker(tail, C14.skinLo, C14.line);
}
function drawHead4(canvas, pose, k) {
  const out = pose.out;
  const bob = 0.7 * k * Math.sin(pose.step * 2 + 1) * clamp(out, 0, 1);
  const hx = ORIGIN8 + (7 + 15 * out) * k;
  const hy = ORIGIN8 - 3.5 * k + bob;
  const skin = canvas.mask();
  skin.addDisc(hx, hy, 5.4 * k);
  skin.addDisc(hx + 3.6 * k, hy + 1 * k, 3.9 * k);
  for (let n = 0; n <= 4; n++) {
    const s = n / 4;
    skin.addDisc(ORIGIN8 + 10 * k + (hx - ORIGIN8 - 10 * k) * s, ORIGIN8 - 3 * k + (hy - ORIGIN8 + 3 * k) * s, 3.6 * k);
  }
  canvas.sticker(skin, C14.skin, C14.line);
  canvas.fill(skin.minus(skin.moved(0, 1)), C14.skinHi);
  canvas.fill(skin.minus(skin.moved(0, -1)), C14.skinLo);
  if (out < 0.55) return;
  const ex = round(hx + 1.8 * k);
  const ey = round(hy - 2.4 * k);
  const eyes = canvas.mask();
  const glint = canvas.mask();
  const tall = k < 0.8 ? 2 : 3;
  if (pose.happy) {
    eyes.addPixel(ex, ey + 1).addPixel(ex + 1, ey + 1).addPixel(ex - 1, ey + 2).addPixel(ex + 2, ey + 2);
  } else if (pose.blink) {
    eyes.addPixel(ex, ey + 1).addPixel(ex + 1, ey + 1);
  } else {
    for (let y = 0; y < tall; y++) eyes.addPixel(ex, ey + y).addPixel(ex + 1, ey + y);
    glint.addPixel(ex, ey);
  }
  canvas.fill(eyes, C14.eye);
  canvas.fill(glint, C14.white);
  const blush = canvas.mask();
  const cheek = ex - (k < 0.8 ? 2 : 3);
  for (let x = 0; x < (k < 0.8 ? 2 : 3); x++) blush.addPixel(cheek + x, ey + tall + 1).addPixel(cheek + x, ey + tall + 2);
  canvas.fill(blush.and(skin), C14.blush);
  const mouth = canvas.mask();
  const mx = round(hx + 6.2 * k);
  const my = round(hy + 2.6 * k);
  if (pose.happy) {
    for (let x = -2; x <= 0; x++) mouth.addPixel(mx + x, my).addPixel(mx + x, my + 1);
    canvas.fill(mouth.and(skin), C14.mouth);
  } else {
    mouth.addPixel(mx - 2, my).addPixel(mx - 1, my + 1).addPixel(mx, my + 1).addPixel(mx + 1, my);
    canvas.fill(mouth, C14.line);
  }
}
function mirror(canvas) {
  const flipped = new Canvas(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 1; x < canvas.width; x++) {
      flipped.pixels[y * canvas.width + x] = canvas.pixels[y * canvas.width + canvas.width - x];
    }
  }
  return flipped;
}
function renderSprite12(pose, traits) {
  const k = STAGE_SCALE[traits.stage];
  const canvas = new Canvas(LOCAL12, LOCAL12);
  drawLegs2(canvas, pose, k, false);
  drawTail3(canvas, pose, k);
  drawHead4(canvas, pose, k);
  drawLegs2(canvas, pose, k, true);
  drawShell2(canvas, k);
  drawStuds(canvas, k, traits.marks);
  canvas.strengthenEdges([[C14.line, C14.rim]]);
  return pose.facing < 0 ? mirror(canvas) : canvas;
}
function spriteOffset7(pose) {
  return [round(pose.x) - ORIGIN8, round(pose.y) - ORIGIN8];
}
var prepare13 = perTraits((traits) => {
  const k = STAGE_SCALE[traits.stage];
  const poses = buildPoses14(traits);
  const bubbles2 = makeSparks(
    BUBBLES3,
    FRAMES15,
    (birth) => {
      const pose = poses[birth];
      return [pose.x + (birth * 7 % 9 - 4) * k * 1.2, pose.y - (SHELL_RY + 3) * k];
    },
    { life: [24, 44], vx: [-0.1, 0.1], vy: [-0.5, -0.28] }
  );
  return { poses, bubbles: bubbles2 };
});
function draw14(index, traits) {
  const { poses, bubbles: bubbles2 } = prepare13(traits);
  const frame = new Canvas(WIDTH15, HEIGHT15);
  forEachSpark(bubbles2, index, FRAMES15, (x, y, age) => {
    const dots = age < 0.45 ? [[x, y]] : [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1]
    ];
    for (const [px, py] of dots) {
      if (px >= MARGIN15 && px < WIDTH15 - MARGIN15 && py >= MARGIN15 && py < HEIGHT15 - MARGIN15) {
        frame.pixels[py * WIDTH15 + px] = C14.bubble;
      }
    }
  });
  const pose = poses[index];
  const [ox, oy] = spriteOffset7(pose);
  renderSprite12(pose, traits).stampOnto(frame, ox, oy, MARGIN15);
  return frame.pixels;
}
var turtle = defineCritter({
  id: "turtle",
  name: "Turtle",
  blurb: "Plods along under a patterned shell, and once a loop ducks inside and pops out grinning.",
  alt: "Animated pixel art of a turtle with a patterned shell, walking around the frame and once a loop ducking into its shell and popping out grinning",
  width: WIDTH15,
  height: HEIGHT15,
  frames: FRAMES15,
  delayMs: 60,
  poster: 20,
  colourNames: COLOUR_NAMES21,
  bodyColour: "shell",
  accentColours: ["scute", "scuteHi", "bubble"],
  fixedColours: ["eye", "white", "blush", "plastron", "plastronLo"],
  edgeColours: ["rim", "bubble"],
  colourways: [
    {
      id: "pond",
      name: "Pond",
      colours: {
        rim: "#3f8f55",
        line: "#1d4a2c",
        shell: "#2f7d4f",
        shellHi: "#58a870",
        shellLo: "#1f5a3a",
        scute: "#8fc95a",
        scuteHi: "#bde57e",
        plastron: "#f1e3a8",
        plastronLo: "#d4bf7a",
        skin: "#a6cf70",
        skinHi: "#c4e290",
        skinLo: "#76a24b",
        eye: "#1d2b1a",
        white: "#ffffff",
        blush: "#f59a8a",
        mouth: "#7a3b2c",
        bubble: "#4fa8e0"
      }
    },
    {
      id: "honey",
      name: "Honey",
      colours: {
        rim: "#b07a2c",
        line: "#5e3a12",
        shell: "#9a5e22",
        shellHi: "#c88a42",
        shellLo: "#6f4012",
        scute: "#f0b64a",
        scuteHi: "#ffd985",
        plastron: "#f1e3a8",
        plastronLo: "#d4bf7a",
        skin: "#d8b676",
        skinHi: "#ecd29a",
        skinLo: "#b08a4c",
        eye: "#2c1a06",
        white: "#ffffff",
        blush: "#f59a8a",
        mouth: "#7a3b2c",
        bubble: "#3f9fd8"
      }
    },
    {
      id: "blueberry",
      name: "Blueberry",
      colours: {
        rim: "#5a6fd0",
        line: "#26307a",
        shell: "#4a5fb8",
        shellHi: "#7388dc",
        shellLo: "#34428c",
        scute: "#a9b9ff",
        scuteHi: "#d2dcff",
        plastron: "#f1e3a8",
        plastronLo: "#d4bf7a",
        skin: "#8fb0e8",
        skinHi: "#b4cbf4",
        skinLo: "#6288c8",
        eye: "#141a3a",
        white: "#ffffff",
        blush: "#f59a8a",
        mouth: "#7a3b2c",
        bubble: "#e0708c"
      }
    }
  ],
  draw: draw14
});

// src/critters/index.ts
var critters = [dragon, axolotl, jellyfish, ghost, robot, cat, frog, mushroom, turtle, bat, penguin, fox, turkey, pikachu, charmander, bulbasaur, squirtle, chespin, fennekin, froakie];
function findCritter(id) {
  return critters.find((critter) => critter.id === id);
}

// src/engine/gif.ts
var TRANSPARENT = 0;
var ByteWriter = class {
  buffer = new Uint8Array(1 << 20);
  length = 0;
  reserve(extra) {
    if (this.length + extra <= this.buffer.length) return;
    const bigger = new Uint8Array(Math.max(this.buffer.length * 2, this.length + extra));
    bigger.set(this.buffer.subarray(0, this.length));
    this.buffer = bigger;
  }
  byte(value) {
    this.reserve(1);
    this.buffer[this.length++] = value;
  }
  word(value) {
    this.byte(value & 255);
    this.byte(value >> 8);
  }
  bytes(values) {
    this.reserve(values.length);
    this.buffer.set(values, this.length);
    this.length += values.length;
  }
  text(value) {
    for (let i = 0; i < value.length; i++) this.byte(value.charCodeAt(i));
  }
  result() {
    return this.buffer.slice(0, this.length);
  }
};
var HASH_SIZE = 1 << 14;
var hashKeys = new Int32Array(HASH_SIZE);
var hashCodes = new Int16Array(HASH_SIZE);
function writeLzw(out, pixels, minCodeSize) {
  const clear = 1 << minCodeSize;
  const end = clear + 1;
  out.byte(minCodeSize);
  const block = new Uint8Array(255);
  let blockLength = 0;
  let bitBuffer = 0;
  let bitCount = 0;
  let codeSize = minCodeSize + 1;
  let nextCode = end + 1;
  const emit = (code) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      block[blockLength++] = bitBuffer & 255;
      bitBuffer >>>= 8;
      bitCount -= 8;
      if (blockLength === 255) {
        out.byte(255);
        out.bytes(block);
        blockLength = 0;
      }
    }
  };
  hashKeys.fill(-1);
  emit(clear);
  let current = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const pixel = pixels[i];
    const key = current << 8 | pixel;
    let slot = (current << 6 ^ pixel) & HASH_SIZE - 1;
    while (hashKeys[slot] !== -1 && hashKeys[slot] !== key) {
      slot = slot + 1 & HASH_SIZE - 1;
    }
    if (hashKeys[slot] === key) {
      current = hashCodes[slot];
      continue;
    }
    emit(current);
    if (nextCode === 4096) {
      emit(clear);
      hashKeys.fill(-1);
      codeSize = minCodeSize + 1;
      nextCode = end + 1;
    } else {
      if (nextCode === 1 << codeSize) codeSize++;
      hashKeys[slot] = key;
      hashCodes[slot] = nextCode++;
    }
    current = pixel;
  }
  emit(current);
  if (nextCode === 1 << codeSize && codeSize < 12) codeSize++;
  emit(end);
  if (bitCount > 0) block[blockLength++] = bitBuffer & 255;
  if (blockLength > 0) {
    out.byte(blockLength);
    out.bytes(block.subarray(0, blockLength));
  }
  out.byte(0);
}
function encodeGif(critter, colourway, traits = DEFAULT_TRAITS) {
  const { width, height, frames, delayMs } = critter;
  const palette = paletteOf(critter, colourway);
  const colours = palette.length / 3;
  let tableBits = 2;
  while (1 << tableBits < colours) tableBits++;
  const out = new ByteWriter();
  out.text("GIF89a");
  out.word(width * SCALE);
  out.word(height * SCALE);
  out.byte(128 | tableBits - 1);
  out.byte(TRANSPARENT);
  out.byte(0);
  out.bytes(palette);
  out.bytes(new Uint8Array((1 << tableBits) * 3 - palette.length));
  out.bytes([33, 255, 11]);
  out.text("NETSCAPE2.0");
  out.bytes([3, 1, 0, 0, 0]);
  const delay = Math.round(delayMs / 10);
  for (let index = 0; index < frames; index++) {
    const pixels = critter.frame(index, traits);
    let left = width;
    let right = -1;
    let top = height;
    let bottom = -1;
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i++) {
        if (pixels[i] === TRANSPARENT) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
    }
    if (right < 0) {
      left = right = top = bottom = 0;
    }
    out.bytes([33, 249, 4, 2 << 2 | 1]);
    out.word(delay);
    out.bytes([TRANSPARENT, 0]);
    const tileWidth = (right - left + 1) * SCALE;
    const tileHeight = (bottom - top + 1) * SCALE;
    out.byte(44);
    out.word(left * SCALE);
    out.word(top * SCALE);
    out.word(tileWidth);
    out.word(tileHeight);
    out.byte(0);
    const tile = new Uint8Array(tileWidth * tileHeight);
    for (let y = 0; y < tileHeight; y++) {
      const sourceRow = (top + Math.floor(y / SCALE)) * width + left;
      for (let x = 0; x < tileWidth; x++) {
        tile[y * tileWidth + x] = pixels[sourceRow + Math.floor(x / SCALE)];
      }
    }
    writeLzw(out, tile, tableBits);
  }
  out.byte(59);
  return out.result();
}

// src/site/links.ts
var WORKFLOW_PATH = ".github/workflows/critter.yml";
var SITE_URL = "https://critters.aryamantepal.com";

// src/action/activity.ts
var API = "https://api.github.com";
async function graphql(request, query) {
  const response = await request.fetch(`${API}/graphql`, {
    method: "POST",
    headers: { Authorization: `Bearer ${request.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: request.login } })
  });
  if (!response.ok) throw new Error(`GitHub's GraphQL API answered ${response.status}`);
  return await response.json();
}
function userOrNull(result) {
  const unexpected = result.errors?.find((error) => error.type !== "NOT_FOUND");
  if (unexpected) throw new Error(unexpected.message);
  return result.data?.user ?? null;
}
var CALENDAR_QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionYears
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;
function yearWindow(year, now, from = `${year}-01-01T00:00:00Z`) {
  return { year, from, to: year === now.getUTCFullYear() ? now.toISOString() : `${year}-12-31T23:59:59Z` };
}
function totalsQuery(windows) {
  const aliases = windows.map(
    ({ year, from, to }) => `    y${year}: contributionsCollection(from: "${from}", to: "${to}") {
      contributionCalendar { totalContributions }
    }`
  );
  return `query($login: String!) {
  user(login: $login) {
${aliases.join("\n")}
  }
}`;
}
async function sumContributions(request, windows) {
  if (windows.length === 0) return 0;
  const result = await graphql(
    request,
    totalsQuery(windows)
  );
  const user = userOrNull(result);
  if (!user) throw new Error("GitHub stopped finding the user between two requests");
  return Object.values(user).reduce((sum, year) => sum + year.contributionCalendar.totalContributions, 0);
}
function lifetimeContributions(request, years) {
  return sumContributions(request, years.map((year) => yearWindow(year, request.now)));
}
function contributionsSince(request, since) {
  const start = since < request.now ? since : request.now;
  const windows = [yearWindow(start.getUTCFullYear(), request.now, start.toISOString())];
  for (let year = start.getUTCFullYear() + 1; year <= request.now.getUTCFullYear(); year++) {
    windows.push(yearWindow(year, request.now));
  }
  return sumContributions(request, windows);
}
async function languagesOf(request) {
  const response = await request.fetch(
    `${API}/users/${encodeURIComponent(request.login)}/repos?per_page=100&type=owner&sort=pushed`,
    { headers: { Authorization: `Bearer ${request.token}`, Accept: "application/vnd.github+json" } }
  );
  if (!response.ok) throw new Error(`GitHub's repository list answered ${response.status}`);
  return topLanguages(await response.json());
}
async function readActivity(request) {
  const calendar = userOrNull(await graphql(request, CALENDAR_QUERY));
  if (!calendar) return null;
  const { contributionYears, contributionCalendar } = calendar.contributionsCollection;
  const [lifetime, languages] = await Promise.all([
    lifetimeContributions(request, contributionYears),
    languagesOf(request)
  ]);
  return {
    activity: {
      lifetimeContributions: lifetime,
      days: contributionCalendar.weeks.flatMap((week) => week.contributionDays)
    },
    languages
  };
}
async function listCommits(request, url) {
  const response = await request.fetch(url, {
    headers: { Authorization: `Bearer ${request.token}`, Accept: "application/vnd.github+json" }
  });
  if (!response.ok) throw new Error(`GitHub's commit list answered ${response.status}`);
  return { commits: await response.json(), link: response.headers.get("link") ?? "" };
}
async function workflowAdded(request, env) {
  const repo = env.GITHUB_REPOSITORY;
  if (!repo) throw new Error("GITHUB_REPOSITORY isn't set");
  const ref = env.GITHUB_WORKFLOW_REF ?? "";
  const path = ref.startsWith(`${repo}/`) && ref.includes("@") ? ref.slice(repo.length + 1, ref.indexOf("@")) : WORKFLOW_PATH;
  const newest = await listCommits(request, `${API}/repos/${repo}/commits?path=${encodeURIComponent(path)}&per_page=1`);
  const last = /<([^>]+)>;\s*rel="last"/.exec(newest.link)?.[1];
  const oldest = last ? (await listCommits(request, last)).commits[0] : newest.commits[0];
  return oldest ? new Date(oldest.commit.author?.date ?? oldest.commit.committer.date) : void 0;
}
async function readEggContributions(request, env) {
  const found = await workflowAdded(request, env);
  const addedAt = found ?? request.now;
  return { sinceAdded: await contributionsSince(request, addedAt), addedAt, poolDate: found ?? new Date(POOL_EPOCH) };
}

// src/action/asset.ts
var import_node_fs = require("node:fs");
function assetRawUrl(repository, branch, gifPath) {
  const encode = (text) => text.split("/").map(encodeURIComponent).join("/");
  return `https://raw.githubusercontent.com/${repository}/${encode(branch)}/${encode(gifPath)}`;
}
function isCritterSrc(repository, gifPath) {
  const prefix = `https://raw.githubusercontent.com/${repository}/`;
  const suffix = `/${gifPath.split("/").map(encodeURIComponent).join("/")}`;
  return (src) => src === gifPath || src.startsWith(prefix) && src.endsWith(suffix) && src.length > prefix.length + suffix.length;
}
function pushAssetBranch(push, run) {
  const remote = push.remote ?? "origin";
  const index = ".git/git-critters-asset.index";
  const day = new Date(Date.UTC(push.date.getUTCFullYear(), push.date.getUTCMonth(), push.date.getUTCDate()));
  const stamp = day.toISOString();
  const env = { GIT_INDEX_FILE: index };
  (0, import_node_fs.rmSync)(index, { force: true });
  try {
    run(["read-tree", "--empty"], env);
    run(["add", "--force", "--", push.gifPath], env);
    const tree = run(["write-tree"], env).trim();
    const commit = run(["commit-tree", tree, "-m", push.message], { ...env, GIT_AUTHOR_DATE: stamp, GIT_COMMITTER_DATE: stamp }).trim();
    run(["push", "--force", remote, `${commit}:refs/heads/${push.branch}`]);
    return commit;
  } finally {
    (0, import_node_fs.rmSync)(index, { force: true });
  }
}

// src/action/keepalive.ts
var KEEP_ALIVE_AFTER_DAYS = 50;
var KEEP_ALIVE_MESSAGE = "critter: keep the nightly run active";
function needsKeepAlive(latestCommit, now) {
  return now.getTime() - latestCommit.getTime() >= KEEP_ALIVE_AFTER_DAYS * 24 * 60 * 60 * 1e3;
}

// src/action/readme.ts
var START2 = "<!-- git-critters:start -->";
var END = "<!-- git-critters:end -->";
var KIT_URL = "https://github.com/aryamantepal/git-critters";
var README_CRITTER_WIDTH = 720;
var README_CRITTER_ALT = "An evolving pixel-art git-critter";
function escapeAttribute(text) {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
function critterBlock(gifPath) {
  return [
    START2,
    '<p align="center">',
    `  <a href="${SITE_URL}">`,
    `    <img src="${escapeAttribute(gifPath)}" width="${README_CRITTER_WIDTH}" alt="${README_CRITTER_ALT}" />`,
    "  </a>",
    "  <br />",
    `  <sub>Made with <a href="${KIT_URL}">git-critters</a> | <a href="${SITE_URL}">Hatch your own</a></sub>`,
    "</p>",
    END
  ].join("\n");
}
var OTHER_CREATURES = ["github.com/yalongwastaken/git-koi"];
function otherCreature(readme) {
  for (const match of readme.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/gi)) {
    const html = match[0];
    if (/<img\b/i.test(html) && OTHER_CREATURES.some((repo) => html.includes(repo))) {
      return { start: match.index, end: match.index + html.length };
    }
  }
  return null;
}
function hasOtherCreature(readme) {
  return !(readme.includes(START2) && readme.includes(END)) && otherCreature(readme) !== null;
}
var OTHER_CREATURE_LEFTOVERS = "This takes the place of your git-koi koi. Its workflow will keep redrawing a GIF nobody sees, so delete .github/workflows/koi.yml and the koi folder.";
function retargetCritterSrc(readme, ours, to) {
  const start = readme.indexOf(START2);
  const end = readme.indexOf(END);
  if (start === -1 || end <= start) return readme;
  const block = readme.slice(start, end).replace(/src="([^"]*)"/g, (whole, value) => {
    const src = value.replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    return ours(src) ? `src="${escapeAttribute(to)}"` : whole;
  });
  return readme.slice(0, start) + block + readme.slice(end);
}
function withCritterBlock(readme, block) {
  const start = readme.indexOf(START2);
  const end = readme.indexOf(END);
  if (start !== -1 && end > start) return readme;
  const other = otherCreature(readme);
  if (other) return readme.slice(0, other.start) + block + readme.slice(other.end);
  return readme.trim() === "" ? `${block}
` : `${block}

${readme}`;
}

// src/action/main.ts
var SURPRISE = "surprise";
function input(name) {
  return (process.env[`INPUT_${name.toUpperCase()}`] ?? "").trim();
}
function fail(message) {
  console.log(`::error::${message}`);
  process.exit(1);
}
function flag(name) {
  const value = (input(name) || "false").toLowerCase();
  if (value !== "true" && value !== "false") fail(`${name} must be true or false, not "${input(name)}".`);
  return value === "true";
}
function git(...args) {
  return (0, import_node_child_process.execFileSync)("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
}
function gitEnv(env, ...args) {
  return (0, import_node_child_process.execFileSync)("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, ...env } });
}
function gitRunner(args, env) {
  return env ? gitEnv(env, ...args) : git(...args);
}
function useBotIdentity() {
  git("config", "user.name", "github-actions[bot]");
  git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com");
}
async function lookUp(login, now, forEgg) {
  try {
    const request = { login, token: input("token"), now, fetch };
    const look = await readActivity(request);
    if (!look) {
      console.log(`::warning::GitHub has no user called ${login}, so there's no activity to draw from.`);
      return null;
    }
    return { look, egg: forEgg ? await readEggContributions(request, process.env) : void 0 };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.log(`::warning::Couldn't read ${login}'s activity from GitHub: ${reason.replace(/\s+/g, " ")}`);
    return null;
  }
}
async function main() {
  const critterInput = input("critter");
  const automatic = critterInput === "";
  const legacySurprise = critterInput === SURPRISE;
  const usernameChosen = automatic || legacySurprise;
  const picked = usernameChosen ? void 0 : findCritter(critterInput);
  if (!usernameChosen && !picked) {
    fail(`Unknown critter "${input("critter")}". Choose from: ${[...critters.map((c) => c.id), SURPRISE].join(", ")}.`);
  }
  const activity = flag("activity");
  const eggOn = flag("egg") || usernameChosen;
  if (eggOn && !activity) {
    fail(
      `${usernameChosen ? "An automatic hatchling" : "egg: true"} needs activity: true, since the egg hatches from your contributions.`
    );
  }
  const colour = input("colour");
  if (colour === LANGUAGES_COLOURWAY && !activity) {
    fail(`colour: ${LANGUAGES_COLOURWAY} draws from your languages, so it needs activity: true.`);
  }
  const fixed8 = colour !== "" && colour !== LANGUAGES_COLOURWAY;
  if (fixed8 && usernameChosen) {
    fail(
      `An automatic hatchling can't use the fixed colour "${colour}", since each colour belongs to one critter. Use colour: ${LANGUAGES_COLOURWAY}, or leave colour out.`
    );
  }
  if (fixed8 && picked && !picked.colourways.some((way) => way.id === colour)) {
    fail(
      `${picked.name} doesn't come in "${colour}". Choose from: ${picked.colourways.map((way) => way.id).join(", ")}${activity ? `, or ${LANGUAGES_COLOURWAY}` : ""}.`
    );
  }
  const gifPath = input("output") || "critter.gif";
  if (gifPath.startsWith("/") || gifPath.split("/").includes("..")) {
    fail(`output must be a path inside the repository, not "${gifPath}".`);
  }
  const assetBranch = input("branch");
  if (assetBranch) {
    let valid = true;
    try {
      git("check-ref-format", "--branch", assetBranch);
    } catch {
      valid = false;
    }
    if (!valid) fail(`branch must be a valid branch name, not "${assetBranch}".`);
    const current = process.env.GITHUB_REF_NAME ?? git("branch", "--show-current").trim();
    if (assetBranch === current) {
      fail(`branch must not be the current branch "${current}", where the README commit still goes.`);
    }
    if (!process.env.GITHUB_REPOSITORY) fail("branch needs GITHUB_REPOSITORY to build the image URL.");
  }
  const readmeName = (0, import_node_fs2.readdirSync)(".").find((name) => /^readme(\.md)?$/i.test(name)) ?? "README.md";
  const readme = (0, import_node_fs2.existsSync)(readmeName) ? (0, import_node_fs2.readFileSync)(readmeName, "utf8") : "";
  const now = /* @__PURE__ */ new Date();
  let plan;
  if (!activity) {
    const critter = picked;
    const way = fixed8 ? colour : critter.colourways[0].id;
    plan = {
      critter,
      colourway: way,
      traits: DEFAULT_TRAITS,
      message: `critter: draw the ${way} ${critter.id}`,
      added: `Added the ${way} ${critter.id}`
    };
  } else {
    const login = input("login");
    if (!login) fail("login is empty, so there's no one to draw the critter for.");
    const reading = await lookUp(login, now, eggOn);
    if (!reading && (assetBranch ? assetBranchExists(assetBranch) : (0, import_node_fs2.existsSync)(gifPath))) {
      console.log("Leaving the critter as it was, and trying again at the next run.");
      return;
    }
    if (eggOn && (!reading?.egg || !hasHatched(reading.egg.sinceAdded))) {
      const message = `critter: draw the egg for ${yesterday(now)}`;
      if (reading?.egg) {
        console.log(`Drawing the egg: ${reading.egg.sinceAdded} of ${HATCH_AFTER} contributions.`);
        plan = {
          critter: egg,
          colourway: languageColourway(egg, reading.look.languages),
          traits: { stage: crackLevelFor(reading.egg.sinceAdded), marks: 0, mood: moodFor(reading.look.activity.days, now) },
          message,
          added: "Added the egg"
        };
      } else {
        console.log("Drawing an uncracked egg for now.");
        plan = { critter: egg, colourway: egg.colourways[0].id, traits: FRESH_EGG, message, added: "Added the egg" };
      }
    } else {
      const critter = picked ?? findCritter(legacySurprise ? legacySurpriseFor(login) : hatchlingFor(login, reading?.egg?.poolDate));
      let colourway = fixed8 ? colour : critter.colourways[0].id;
      let traits = DEFAULT_TRAITS;
      if (reading) {
        traits = traitsFor(reading.look.activity, now);
        if (!fixed8) colourway = languageColourway(critter, reading.look.languages);
        console.log(
          `Drawing from ${login}'s activity: stage ${traits.stage}, ${traits.marks} marks, ${traits.mood}${fixed8 ? "" : `, coloured by ${reading.look.languages.join(" and ") || "the default colours"}`}.`
        );
      } else {
        console.log("Drawing the default critter for now.");
      }
      plan = {
        critter,
        colourway,
        traits,
        message: `critter: draw the ${critter.id} for ${yesterday(now)}`,
        added: `Added the ${critter.id}`
      };
    }
  }
  (0, import_node_fs2.mkdirSync)((0, import_node_path.dirname)(gifPath), { recursive: true });
  (0, import_node_fs2.writeFileSync)(gifPath, encodeGif(plan.critter, plan.colourway, plan.traits));
  const blockSrc = assetBranch ? assetRawUrl(process.env.GITHUB_REPOSITORY, assetBranch, gifPath) : gifPath;
  const repository = process.env.GITHUB_REPOSITORY;
  const ours = repository ? isCritterSrc(repository, gifPath) : (src) => src === gifPath;
  const nextReadme = withCritterBlock(retargetCritterSrc(readme, ours, blockSrc), critterBlock(blockSrc));
  const readmeChanged = nextReadme !== readme;
  if (readmeChanged) (0, import_node_fs2.writeFileSync)(readmeName, nextReadme);
  if (hasOtherCreature(readme)) console.log(`::notice::${OTHER_CREATURE_LEFTOVERS}`);
  if (assetBranch) {
    useBotIdentity();
    pushAssetBranch({ gifPath, branch: assetBranch, message: plan.message, date: now }, gitRunner);
    console.log(`${gifPath} now sits on ${assetBranch} as a single commit.`);
    if (readmeChanged) {
      git("add", "--force", "--", readmeName);
      git("commit", "--quiet", "--message", plan.message);
      git("push", "--quiet");
      console.log(`${plan.added} to ${readmeName}.`);
    } else {
      console.log("The README is already up to date, so the default branch gets no commit.");
    }
    if (activity && needsKeepAlive(new Date(git("log", "-1", "--format=%cI").trim()), now)) {
      useBotIdentity();
      git("commit", "--quiet", "--allow-empty", "--message", KEEP_ALIVE_MESSAGE);
      git("push", "--quiet");
      console.log("The last commit is getting old, so this made an empty one to keep the nightly run active.");
    }
    return;
  }
  git("add", "--force", "--", gifPath, ...readmeChanged ? [readmeName] : []);
  if (git("diff", "--cached", "--name-only").trim() === "") {
    console.log("The critter is already up to date, so there's nothing to commit.");
    if (activity && needsKeepAlive(new Date(git("log", "-1", "--format=%cI").trim()), now)) {
      useBotIdentity();
      git("commit", "--quiet", "--allow-empty", "--message", KEEP_ALIVE_MESSAGE);
      git("push", "--quiet");
      console.log("The last commit is getting old, so this made an empty one to keep the nightly run active.");
    }
    return;
  }
  useBotIdentity();
  git("commit", "--quiet", "--message", plan.message);
  git("push", "--quiet");
  console.log(`${plan.added} to ${readmeName}.`);
}
function assetBranchExists(branch) {
  try {
    return git("ls-remote", "--heads", "origin", `refs/heads/${branch}`).trim() !== "";
  } catch {
    return true;
  }
}
main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
