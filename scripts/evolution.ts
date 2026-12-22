// Render the evolution of each starter, one GIF per step, into docs/evolution:
//   npm run evolution
import { mkdirSync, writeFileSync } from "node:fs";
import { bulbasaur } from "../src/critters/bulbasaur.ts";
import { charmander } from "../src/critters/charmander.ts";
import { chespin } from "../src/critters/chespin.ts";
import { fennekin } from "../src/critters/fennekin.ts";
import { froakie } from "../src/critters/froakie.ts";
import type { KantoCritter } from "../src/critters/kanto.ts";
import { pikachu } from "../src/critters/pikachu.ts";
import { squirtle } from "../src/critters/squirtle.ts";
import { encodeGif } from "../src/engine/gif.ts";
import type { Traits } from "../src/engine/traits.ts";

const lines: readonly KantoCritter[] = [pikachu, charmander, bulbasaur, squirtle, chespin, fennekin, froakie];
mkdirSync("docs/evolution", { recursive: true });
for (const critter of lines) {
  for (const to of [1, 2, 3] as Traits["stage"][]) {
    const from = (to - 1) as Traits["stage"];
    if (critter.formAt(from) === critter.formAt(to)) continue;
    const evolution = critter.evolution(from, to);
    const path = `docs/evolution/${critter.id}-${to}.gif`;
    const gif = encodeGif(evolution, critter.colourways[0].id);
    writeFileSync(path, gif);
    console.log(`${path}: ${evolution.name}, ${(gif.length / 1000).toFixed(0)} KB`);
  }
}
