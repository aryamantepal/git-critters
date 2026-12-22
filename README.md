# git-critters

Pixel-art critters for your GitHub profile README. Add an egg in one click and discover the hatchling chosen from your username, or pick a starter that evolves.

**[Add a critter](https://critters.aryamantepal.com)**

<a href="https://critters.aryamantepal.com">
  <img src="docs/showcase.gif" width="720" alt="The speckled egg cracking and all twelve pixel-art critters, each in different language colours" />
</a>

### Starters that evolve

The Kanto starters Pikachu, Charmander, Bulbasaur and Squirtle, and the Kalos starters Chespin, Fennekin and Froakie, evolve as your contributions grow. Each one uses its moves: Thunderbolt and Electro Ball, Ember and Scratch, Razor Leaf and Vine Whip, Water Gun and Bubble. In Kalos, Chesnaught raises a Spiky Shield, Delphox casts Mystical Fire, and Froakie's line hops everywhere until Greninja leaps to throw a Water Shuriken. Pick your starter: [Pikachu](https://critters.aryamantepal.com/?critter=pikachu), [Charmander](https://critters.aryamantepal.com/?critter=charmander), [Bulbasaur](https://critters.aryamantepal.com/?critter=bulbasaur), [Squirtle](https://critters.aryamantepal.com/?critter=squirtle), [Chespin](https://critters.aryamantepal.com/?critter=chespin), [Fennekin](https://critters.aryamantepal.com/?critter=fennekin) or [Froakie](https://critters.aryamantepal.com/?critter=froakie).

<a href="#starters">
  <img src="docs/kanto.gif" width="720" alt="Each Kanto line from first form to last: Pikachu to Raichu, Charmander to Charmeleon to Charizard, Bulbasaur to Ivysaur to Venusaur, and Squirtle to Wartortle to Blastoise, each walking and using its moves" />
</a>

<a href="#starters">
  <img src="docs/kalos.gif" width="720" alt="Each Kalos line from first form to last: Chespin to Quilladin to Chesnaught, Fennekin to Braixen to Delphox, and Froakie to Frogadier to Greninja, each using its moves" />
</a>

## How it works

1. On the site, keep the mystery egg or pick a starter, then enter your GitHub username. The preview shows it with your real README content, in GitHub's light and dark themes.
2. **Add to my GitHub** opens GitHub's new-file page with one small workflow already filled in.
3. You commit it. Choose "Create a new branch" on that screen if you'd rather review it as a pull request.
4. The workflow draws the critter, saves `critter.gif`, and adds a starter block to your README. If you already show a koi from [git-koi](https://github.com/yalongwastaken/git-koi), the critter takes its place instead. Your other text stays as it is.
5. Every night, just after midnight UTC, it runs again and redraws the critter from your public GitHub activity.

### The egg

The workflow starts with a speckled egg coloured from your languages. The egg cracks as you contribute and reveals your hatchling after 25 contributions since you added the workflow. After that it follows the activity rules below.

The count starts the day you add the workflow, not from your lifetime total, so everyone starts with an egg. The date comes from the first commit of the workflow file, so there's nothing extra stored in your repo.

You can't pick what hatches. The critter is deterministically chosen from your username, so the same username always receives the same hatchling, and it never changes once hatched. Nothing in the workflow, logs, commit messages or image description says which one it is until it hatches.

There's nothing to sign in to and no server. Everything on the site runs in your browser, and the workflow runs on your repo's own GitHub Actions with its built-in token.

### What your activity changes

Your username decides the species, unless you picked a starter. Your activity decides how it looks.

| Activity | Changes | Levels |
| --- | --- | --- |
| Languages | Colour | Your most-used language across your public, non-fork repos sets the body colour, and the second sets the accents. |
| Lifetime contributions | Size | Hatchling under 100, young from 100, grown from 1,000, elder from 5,000 |
| Longest streak in the past year | Marks | None under 7 days, one mark from 7, two from 30, three from 100 |
| Contributions yesterday (UTC) | Motion | Resting at 0, steady from 1, lively from 5 |
| Contributions since you added the workflow | Egg | One more crack every quarter of the way, and hatches after 25 contributions |

Marks follow the longest streak, not the current one, so missing a day doesn't take one away, though a streak stops counting once it's more than a year old. Days are UTC.

The site can't read contributions without a token, so its preview shows the fresh egg in your real language colours, or each of a starter's forms in turn. The real critter comes from your activity when the workflow runs.

If GitHub's data can't be read, the critter you already have stays and the run still passes, with a warning. On a first run it draws an uncracked egg.

Each night's run commits only when the GIF changes, which adds roughly 300 to 800 KB to your profile repo's history each time. If nothing has changed for 50 days, it makes an empty commit, because GitHub turns off scheduled workflows in public repos after 60 days without activity.

## Without the site

Add this to your profile repo (the one named after your username) as `.github/workflows/critter.yml`:

```yaml
# Draws a pixel-art critter from your GitHub activity and adds it to this README.
# Your username determines which critter is inside the egg: https://critters.aryamantepal.com
name: Critter

on:
  push:
    paths: [.github/workflows/critter.yml]
  workflow_dispatch:
  schedule:
    - cron: "37 0 * * *" # after midnight UTC, when yesterday's activity is complete

permissions:
  contents: write

concurrency: critter

jobs:
  critter:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: aryamantepal/git-critters@v1
        with:
          activity: true
```

For a starter, add its `critter` line under `with:`, which is what the site does when you pick one. The site doesn't offer the other critters by name, since those come from the egg, but for backwards compatibility the Action still accepts these explicit `critter` and `colour` values:

| `critter` | `colour` |
| --- | --- |
| `dragon` | `ember`, `frost`, `moss` |
| `axolotl` | `blossom`, `gold`, `dusk` |
| `jellyfish` | `lagoon`, `orchid`, `coral` |
| `ghost` | `moon`, `mint`, `peach` |
| `robot` | `cobalt`, `copper`, `lemon` |
| `cat` | `marmalade`, `smoke`, `tuxedo` |
| `frog` | `meadow`, `cobalt`, `tomato` |
| `mushroom` | `umber`, `glowcap`, `amethyst` |
| `turtle` | `pond`, `honey`, `blueberry` |
| `bat` | `dusk`, `cocoa`, `mist` |
| `penguin` | `tuxedo`, `ice`, `gentoo` |
| `fox` | `russet`, `arctic`, `silver` |
| `turkey` | `autumn`, `heritage`, `harvest` |
| `pikachu` | `classic`, `shiny` |
| `charmander` | `classic`, `shiny` |
| `bulbasaur` | `classic`, `shiny` |
| `squirtle` | `classic`, `shiny` |
| `chespin` | `classic`, `shiny` |
| `fennekin` | `classic`, `shiny` |
| `froakie` | `classic`, `shiny` |

### Starters

`pikachu`, `charmander`, `bulbasaur`, `squirtle`, `chespin`, `fennekin` and `froakie` are the starters you can pick on the site. They never hatch from the egg. Their size stage picks the form they've evolved into, so they evolve as your lifetime contributions grow:

| `critter` | Under 1,000 | From 1,000 | From 5,000 |
| --- | --- | --- | --- |
| `pikachu` | Pikachu | Pikachu | Raichu |
| `charmander` | Charmander | Charmeleon | Charizard |
| `bulbasaur` | Bulbasaur | Ivysaur | Venusaur |
| `squirtle` | Squirtle | Wartortle | Blastoise |
| `chespin` | Chespin | Quilladin | Chesnaught |
| `fennekin` | Fennekin | Braixen | Delphox |
| `froakie` | Froakie | Frogadier | Greninja |

Their own colours stay as they are, and your languages tint only their sparks, embers, leaves or bubbles and their marks. Each also has a `shiny` colourway.

<img src="docs/evolution/charmander-2.gif" width="360" alt="Animated pixel art of Charmeleon glowing white and evolving into Charizard" />

Leaving `critter` and `colour` out gives you the automatic egg and language colours. Existing workflows with `critter: surprise`, a named critter, `egg`, or a fixed `colour` continue to work, but apart from the starters, the site doesn't generate those choices.

### Customise the README layout

The Action creates the block between `<!-- git-critters:start -->` and `<!-- git-critters:end -->` once. After that, the marked block belongs to you: nightly runs update only `critter.gif` and preserve the README byte for byte. Keep both marker comments and keep the image pointed at `critter.gif`, but move or rewrite everything between them however you like.

GitHub removes custom CSS, inline styles, classes and IDs from rendered Markdown. Use GitHub-supported Markdown and HTML instead, such as image `align` and `width`, tables, `<details>`, and `<picture>`. For example, a borderless side-by-side layout can start with:

```html
<!-- git-critters:start -->
<a href="https://github.com/aryamantepal/git-critters">
  <img align="right" width="240" src="critter.gif" alt="An evolving pixel-art git-critter" />
</a>
<!-- git-critters:end -->

# Hi, I'm your name

Your introduction flows beside the critter.
```

To remove git-critters, delete the workflow, `critter.gif`, and the block between the `git-critters` comments in your README.

**To keep one fixed critter**, set `activity: false` (or remove the line) and delete the `schedule:` lines. Then it draws once, exactly as it always has, and `colour` has to be one from the table.

The workflow also takes `output`, the path to save the GIF to, which defaults to `critter.gif`, and `login` and `token`, which default to the repo's owner and the built-in token. Set `branch` (for example `critter-output`) to keep the GIF off your default branch entirely: each run force-pushes it there as a single parentless commit, and the README image points at that branch's raw URL, so your main history never accumulates binary files. The keep-alive commit every 50 quiet days still lands on the default branch, where GitHub's 60-day switch-off looks.

## Add a critter

Want to design a new critter or contribute to the project? See [CONTRIBUTING.md](CONTRIBUTING.md) for the complete guide, including how to fork the repo and open a pull request.

A critter is one file in `src/critters/`, listed in `src/critters/index.ts`. It says what it's called and which colourways it comes in, and draws any frame on request as a grid of palette indexes. `src/engine/` has the parts for drawing and motion, and the existing critters show how they fit together. `src/critters/ghost.ts` is the simplest place to start.

The rules:

- Every critter must be an original design.
- Every motion must complete a whole number of cycles over the loop, so the last frame flows into the first.
- Draw from `Traits` (`stage`, `marks`, `mood`). `DEFAULT_TRAITS` must give the art you'd ship without them. Size is a re-render of the geometry at `STAGE_SCALE`, inside the same frame. Marks reuse colours you already have and are placed on the body, so they move with it and show at every stage. Mood sets whole-number cycles through `cyclesFor`, how far it roams through `roam`, and how long it keeps its eyes shut through `blinkFrames`. Keep the memo in `perTraits`, so only the latest traits are held.
- A new critter joins automatic hatching when you append it, with a full UTC activation timestamp after publication, to `HATCHLING_POOL` in `src/activity/egg.ts` (and list it in `src/critters/index.ts`). Append only: a workflow added before your critter's activation time keeps hatching from the earlier pool, so an existing user's hatchling never changes species. The four-entry `LEGACY_SURPRISE_POOL` must never change because existing `critter: surprise` workflows still use it.
- Say which colours are `accentColours` (they take the second language's hue), `fixedColours` (they never change), and `edgeColours` (they reach the silhouette), and which one is the `bodyColour`.
- Outlines have to show on both white and `#0d1117`, since GIF transparency is all or nothing.

The tests apply to every critter and colourway automatically, and again across the ends of each trait's range. They read GIFs back and check that they hold exactly what was drawn, never leave the frame, loop without a jump, show on both themes, and stay under 1 MB. They also check that every language's colours keep the outline showing. The egg (`src/critters/egg.ts`, not in the list, since nobody picks it) passes the same checks at every crack level. Each critter's GIF is byte-for-byte repeatable, and with the default traits all 36 colourways are locked to the hashes they had before traits existed.

## Develop

You need Node 24 or later.

```sh
npm ci
npm run dev        # the site, at http://127.0.0.1:8000
npm test
npm run typecheck
npm run render -- dragon ember out.gif   # one GIF, to look at closely
npm run render -- dragon ember out.gif stage=1 marks=2 mood=lively   # at other traits
npm run build      # rebuilds dist/action.cjs, which must be committed
```

The Action runs from the committed bundle, `dist/action.cjs`, so it needs no install step. `v1` is a tag that moves to the latest compatible release.

## Credit

The idea of drawing a creature from someone's activity comes from [git-koi](https://github.com/yalongwastaken/git-koi) by Anthony Yalong, which draws a koi from your GitHub activity. This is a separate implementation, with no code or art taken from it.

Language colours come from [github-linguist](https://github.com/github-linguist/linguist), which is MIT licensed.
