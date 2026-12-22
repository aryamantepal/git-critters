import type { Critter } from "../engine/critter.ts";
import { axolotl } from "./axolotl.ts";
import { bat } from "./bat.ts";
import { bulbasaur } from "./bulbasaur.ts";
import { cat } from "./cat.ts";
import { charmander } from "./charmander.ts";
import { chespin } from "./chespin.ts";
import { dragon } from "./dragon.ts";
import { fennekin } from "./fennekin.ts";
import { fox } from "./fox.ts";
import { froakie } from "./froakie.ts";
import { frog } from "./frog.ts";
import { ghost } from "./ghost.ts";
import { jellyfish } from "./jellyfish.ts";
import { mushroom } from "./mushroom.ts";
import { penguin } from "./penguin.ts";
import { pikachu } from "./pikachu.ts";
import { robot } from "./robot.ts";
import { squirtle } from "./squirtle.ts";
import { turkey } from "./turkey.ts";
import { turtle } from "./turtle.ts";

/** Every critter the Action can draw. To add one, write its file and list it here. */
export const critters: readonly Critter[] = [dragon, axolotl, jellyfish, ghost, robot, cat, frog, mushroom, turtle, bat, penguin, fox, turkey, pikachu, charmander, bulbasaur, squirtle, chespin, fennekin, froakie];

/** Critters you can only ask for by name. The egg never hatches into these. */
export const NAMED_ONLY: readonly string[] = ["pikachu", "charmander", "bulbasaur", "squirtle", "chespin", "fennekin", "froakie"];

export function findCritter(id: string): Critter | undefined {
  return critters.find((critter) => critter.id === id);
}
