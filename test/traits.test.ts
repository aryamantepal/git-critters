// What each trait should look like, measured on the frames themselves.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { critters } from "../src/critters/index.ts";
import type { Critter } from "../src/engine/critter.ts";
import { DEFAULT_TRAITS, perTraits } from "../src/engine/traits.ts";
import type { Mood, Traits } from "../src/engine/traits.ts";

const MOODS: Mood[] = ["resting", "steady", "lively"];
// Every fourth frame is plenty to compare, and keeps this fast.
const STEP = 4;

function sampled(critter: Critter): number[] {
  return Array.from({ length: critter.frames / STEP }, (_, n) => n * STEP);
}

function pixelsOf(critter: Critter, traits: Traits): number[] {
  return sampled(critter).map((i) => critter.frame(i, traits).reduce((n, v) => n + (v ? 1 : 0), 0));
}

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

/** How far the middle of the critter travels over the loop. */
function distanceTravelled(critter: Critter, traits: Traits): number {
  let total = 0;
  let previous: [number, number] | undefined;
  for (const i of [...sampled(critter), critter.frames]) {
    const pixels = critter.frame(i, traits);
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let y = 0; y < critter.height; y++) {
      for (let x = 0; x < critter.width; x++) {
        if (pixels[y * critter.width + x]) {
          sx += x;
          sy += y;
          n++;
        }
      }
    }
    const here: [number, number] = [sx / n, sy / n];
    if (previous) total += Math.hypot(here[0] - previous[0], here[1] - previous[1]);
    previous = here;
  }
  return total;
}

for (const critter of critters) {
  describe(`${critter.name} traits`, () => {
    test("each stage is bigger than the one before, in the same frame", () => {
      const stages = [0, 1, 2, 3] as const;
      const sizes = stages.map((stage) => mean(pixelsOf(critter, { ...DEFAULT_TRAITS, stage })));
      // A critter that evolves keeps its form until the next evolution, and each new form is bigger.
      const formAt = "formAt" in critter ? (critter as Critter & { formAt(stage: number): string }).formAt : undefined;
      for (let i = 1; i < sizes.length; i++) {
        if (formAt && formAt(i) === formAt(i - 1)) assert.equal(sizes[i], sizes[i - 1], sizes.join(", "));
        else assert.ok(sizes[i] > sizes[i - 1] * 1.05, sizes.join(", "));
      }
      if (formAt) assert.notEqual(formAt(0), formAt(3), "it never evolves");
    });

    test("more marks always show up as more", () => {
      for (const stage of [0, 3] as const) {
        const drawn = ([0, 1, 2, 3] as const).map((marks) => {
          const traits = { ...DEFAULT_TRAITS, stage, marks };
          return sampled(critter).map((i) => critter.frame(i, traits));
        });
        const differences = drawn.map((frames) =>
          frames.reduce((total, pixels, i) => total + pixels.reduce((n, v, p) => n + (v !== drawn[0][i][p] ? 1 : 0), 0), 0),
        );
        for (let marks = 1; marks <= 3; marks++) {
          assert.ok(differences[marks] > differences[marks - 1], `stage ${stage}: ${differences.join(", ")}`);
        }
      }
    });

    test("a livelier mood travels further than a resting one, and resting still moves", () => {
      const [resting, steady, lively] = MOODS.map((mood) => distanceTravelled(critter, { ...DEFAULT_TRAITS, mood }));
      assert.ok(resting > 0);
      assert.ok(resting < steady, `${resting} against ${steady}`);
      assert.ok(steady < lively, `${steady} against ${lively}`);
    });
  });
}

test("the Froakie line hops, and leaps higher still for its move", () => {
  const froakie = critters.find((critter) => critter.id === "froakie")!;
  const body = ["skin", "navy"].map((name) => froakie.colourNames.indexOf(name) + 1);
  for (const stage of [0, 2, 3] as const) {
    // The lowest row of its body in each frame, so its splashes and bubbles don't count.
    const feet = Array.from({ length: froakie.frames }, (_, i) =>
      Math.floor(Math.max(...body.map((colour) => froakie.frame(i, { ...DEFAULT_TRAITS, stage }).lastIndexOf(colour))) / froakie.width),
    );
    const ground = Math.max(...feet);
    const highest = (from: number, to: number) => ground - Math.min(...feet.slice(from, to));
    assert.ok(highest(0, 40) > 8, `stage ${stage} hops ${highest(0, 40)}`);
    assert.ok(highest(44, 80) > highest(0, 40) * 1.5, `stage ${stage} leaps ${highest(44, 80)}`);
    assert.equal(feet[42], ground, "it lands between hops");
  }
});

test("only the most recent traits are remembered", () => {
  let built = 0;
  const memo = perTraits((traits) => {
    built++;
    return traits.stage;
  });
  memo({ ...DEFAULT_TRAITS, stage: 1 });
  memo({ ...DEFAULT_TRAITS, stage: 1 });
  assert.equal(built, 1);
  memo({ ...DEFAULT_TRAITS, stage: 2 });
  memo({ ...DEFAULT_TRAITS, stage: 1 });
  assert.equal(built, 3);
});
