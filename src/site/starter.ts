// The critters you can pick instead of the egg, and what the page says about each one.
import { STAGE_FROM } from "../activity/traits.ts";
import { findCritter, NAMED_ONLY } from "../critters/index.ts";
import type { Critter } from "../engine/critter.ts";
import type { Traits } from "../engine/traits.ts";

export type Starter = Critter & { formAt(stage: Traits["stage"]): string };

export interface Form {
  name: string;
  /** The first stage that shows it. */
  stage: Traits["stage"];
  /** The lifetime contributions it takes. */
  from: number;
}

export const starters: readonly Starter[] = NAMED_ONLY.map((id) => findCritter(id) as Starter);

/** Each form a starter takes, from first to last. */
export function formsOf(starter: Starter): Form[] {
  const forms: Form[] = [];
  for (const stage of [0, 1, 2, 3] as const) {
    const name = starter.formAt(stage);
    if (forms.at(-1)?.name !== name) forms.push({ name, stage, from: stage === 0 ? 0 : STAGE_FROM[stage - 1] });
  }
  return forms;
}

/** Such as "Charmeleon from 1,000 lifetime contributions and Charizard from 5,000". */
export function evolvesInto(starter: Starter): string {
  return formsOf(starter)
    .slice(1)
    .map(({ name, from }, i) => `${name} from ${from.toLocaleString("en-US")}${i === 0 ? " lifetime contributions" : ""}`)
    .join(" and ");
}

/** The starter a link such as `?critter=charmander` asks for, or null for the egg. */
export function starterFromQuery(search: string): Starter | null {
  const id = new URLSearchParams(search).get("critter")?.trim().toLowerCase();
  return starters.find((starter) => starter.id === id) ?? null;
}
