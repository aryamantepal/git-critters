import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readEggContributions } from "../src/action/activity.ts";
import {
  crackLevelFor,
  hasHatched,
  HATCH_AFTER,
  HATCHLING_POOL,
  hatchlingFor,
  hatchlingFromPool,
  LEGACY_SURPRISE_POOL,
  legacySurpriseFor,
  POOL_EPOCH,
  poolFor,
} from "../src/activity/egg.ts";
import { egg } from "../src/critters/egg.ts";
import { critters, NAMED_ONLY } from "../src/critters/index.ts";

describe("hatching", () => {
  test("an egg hatches after 25 contributions, and cracks in quarters before that", () => {
    assert.equal(HATCH_AFTER, 25);
    const cases: [number, number][] = [
      [0, 0],
      [6, 0],
      [7, 1],
      [12, 1],
      [13, 2],
      [18, 2],
      [19, 3],
      [24, 3],
    ];
    for (const [contributions, level] of cases) {
      assert.equal(crackLevelFor(contributions), level, String(contributions));
      assert.equal(hasHatched(contributions), false, String(contributions));
    }
    assert.equal(hasHatched(HATCH_AFTER), true);
    assert.equal(hasHatched(HATCH_AFTER - 1), false);
  });

  test("the egg's crack levels all draw differently", () => {
    const frames = [0, 1, 2, 3].map((stage) => egg.draw(30, { stage: stage as 0, marks: 0, mood: "steady" }));
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) assert.notDeepEqual(frames[a], frames[b]);
  });
});

describe("the automatic hatchling", () => {
  test("is the same critter for the same login, whatever its case", () => {
    const locked: Record<string, string> = {
      octocat: "turtle",
      aryamantepal: "jellyfish",
      github: "dragon",
      "ada-lovelace": "robot",
      "Zoe-9": "turkey",
      sam: "axolotl",
      a: "axolotl",
    };
    for (const [login, critter] of Object.entries(locked)) {
      assert.equal(hatchlingFor(login), critter, login);
      assert.equal(hatchlingFor(login.toUpperCase()), critter, login);
    }
  });

  test("can be any current critter, and the pool is frozen", () => {
    assert.deepEqual(
      HATCHLING_POOL.map((entry) => entry.id),
      critters.map((critter) => critter.id).filter((id) => !NAMED_ONLY.includes(id)),
    );
    assert.ok(Object.isFrozen(HATCHLING_POOL));
    const reached = new Set(Array.from({ length: 1000 }, (_, n) => hatchlingFor(`user-${n}`)));
    assert.deepEqual([...reached].sort(), HATCHLING_POOL.map((entry) => entry.id).sort());
  });

  test("only names critters the Action can draw", () => {
    for (const { id } of HATCHLING_POOL) assert.ok(critters.some((c) => c.id === id), id);
  });

  test("every entry has a unique id and a real UTC activation timestamp from the original epoch", () => {
    const ids = HATCHLING_POOL.map((entry) => entry.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const entry of HATCHLING_POOL) {
      assert.match(entry.introducedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/, entry.id);
      assert.ok(!Number.isNaN(Date.parse(entry.introducedAt)), entry.id);
      // No entry may predate the epoch, and the original pool is locked to that day.
      assert.ok(Date.parse(entry.introducedAt) >= Date.parse(POOL_EPOCH), entry.id);
      if (HATCHLING_POOL.indexOf(entry) < 10) assert.equal(entry.introducedAt, POOL_EPOCH, entry.id);
    }
  });

  test("penguin and fox join at the moment v1 shipped them, not at the epoch", () => {
    const ten = HATCHLING_POOL.slice(0, 10);
    const twelve = HATCHLING_POOL.slice(0, 12);
    assert.deepEqual(poolFor(new Date("2026-11-16T22:46:06Z")), ten);
    assert.deepEqual(poolFor(new Date("2026-11-16T22:46:07Z")), twelve);
  });

  test("turkey joins at its activation timestamp", () => {
    const twelve = HATCHLING_POOL.slice(0, 12);
    assert.deepEqual(poolFor(new Date("2026-11-26T21:59:59Z")), twelve);
    assert.deepEqual(poolFor(new Date("2026-11-26T22:00:00Z")), HATCHLING_POOL);
  });
});

describe("pool epochs", () => {
  const FUTURE = "2030-06-01T12:00:00Z";
  const extended = [...HATCHLING_POOL, { id: "unicorn", introducedAt: FUTURE }] as const;
  const beforeFuture = new Date("2026-11-27T00:00:00Z");
  const afterFuture = new Date(FUTURE);

  test("no date sees the whole pool, and the epoch and anything earlier see the original ten", () => {
    const ten = HATCHLING_POOL.slice(0, 10);
    assert.deepEqual(poolFor(undefined), HATCHLING_POOL);
    assert.deepEqual(poolFor(new Date(POOL_EPOCH)), ten);
    assert.deepEqual(poolFor(beforeFuture), HATCHLING_POOL);
    // Before the epoch the original pool is still the fallback.
    assert.deepEqual(poolFor(new Date("2020-01-01T00:00:00Z")), ten);
  });

  test("appending a future critter never changes an earlier workflow's hatchling", () => {
    assert.deepEqual(poolFor(beforeFuture, extended), HATCHLING_POOL);
    for (let n = 0; n < 1000; n++) {
      const login = `user-${n}`;
      assert.equal(hatchlingFromPool(poolFor(beforeFuture, extended), login), hatchlingFor(login, beforeFuture), login);
      assert.equal(hatchlingFor(login, beforeFuture), hatchlingFor(login), login);
      assert.equal(hatchlingFor(login.toUpperCase(), beforeFuture), hatchlingFor(login, beforeFuture), login);
    }
  });

  test("same-day installs before activation keep their original hatchling", () => {
    for (const instant of ["2030-06-01T08:00:00Z", "2030-06-01T11:59:59.999Z"]) {
      const installed = new Date(instant);
      assert.deepEqual(poolFor(installed, extended), HATCHLING_POOL);
      assert.equal(hatchlingFromPool(poolFor(installed, extended), "sam"), hatchlingFor("sam", installed));
    }
  });

  test("a workflow added at a critter's activation time can hatch it", () => {
    assert.equal(poolFor(afterFuture, extended).length, HATCHLING_POOL.length + 1);
    const reached = new Set(Array.from({ length: 1000 }, (_, n) => hatchlingFromPool(poolFor(afterFuture, extended), `user-${n}`)));
    assert.ok(reached.has("unicorn"));
    // And the mapping is still deterministic per login, whatever its case.
    for (const login of ["octocat", "aryamantepal", "Zoe-9"]) {
      assert.equal(hatchlingFromPool(poolFor(afterFuture, extended), login), hatchlingFromPool(poolFor(afterFuture, extended), login.toUpperCase()));
    }
  });
});

describe("legacy critter: surprise", () => {
  test("keeps the original four-way username mapping", () => {
    assert.deepEqual([...LEGACY_SURPRISE_POOL], ["dragon", "axolotl", "jellyfish", "ghost"]);
    assert.ok(Object.isFrozen(LEGACY_SURPRISE_POOL));
    const locked: Record<string, string> = {
      octocat: "jellyfish",
      aryamantepal: "dragon",
      github: "jellyfish",
      "ada-lovelace": "axolotl",
      "Zoe-9": "ghost",
      sam: "dragon",
      a: "dragon",
    };
    for (const [login, critter] of Object.entries(locked)) assert.equal(legacySurpriseFor(login), critter, login);
  });
});

describe("the egg itself", () => {
  test("isn't a species anyone can pick", () => {
    assert.equal(egg.id, "egg");
    assert.ok(!critters.includes(egg));
    assert.ok(!critters.some((c) => c.id === egg.id));
  });

  test("keeps the README image the same size as every critter's", () => {
    for (const critter of critters) {
      assert.equal(egg.width, critter.width);
      assert.equal(egg.height, critter.height);
    }
  });

  test("its alt text says nothing about what's inside", () => {
    assert.match(egg.alt, /speckled egg/);
    for (const critter of critters) {
      assert.ok(!egg.alt.toLowerCase().includes(critter.id), critter.id);
      assert.ok(!egg.alt.toLowerCase().includes(critter.name.toLowerCase()), critter.name);
    }
  });
});

describe("when the workflow was added", () => {
  const NOW = new Date("2026-11-06T00:37:12Z");
  const ENV = { GITHUB_REPOSITORY: "sam/sam", GITHUB_WORKFLOW_REF: "sam/sam/.github/workflows/pet.yml@refs/heads/main" };

  const commit = (date: string) => [{ commit: { committer: { date } } }];

  /** A fetch that answers the commit list from a script and the contribution totals from a table. */
  function fakeFetch(commits: (url: string) => { body: unknown; link?: string; status?: number }, totals = 4) {
    const calls: { url: string; body: string }[] = [];
    const impl = (async (url: string, init?: RequestInit) => {
      const body = String(init?.body ?? "");
      calls.push({ url, body });
      if (url.endsWith("/graphql")) {
        const aliases = [...body.matchAll(/(y\d{4}): contributionsCollection/g)].map((m) => m[1]);
        const user = Object.fromEntries(aliases.map((alias) => [alias, { contributionCalendar: { totalContributions: totals } }]));
        return new Response(JSON.stringify({ data: { user } }));
      }
      const reply = commits(url);
      const headers = reply.link ? { link: reply.link } : undefined;
      return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200, headers });
    }) as typeof fetch;
    return { impl, calls };
  }

  const read = (impl: typeof fetch, env: Record<string, string> = ENV) =>
    readEggContributions({ login: "sam", token: "secret", now: NOW, fetch: impl }, env);

  const windowsOf = (calls: { body: string }[]) =>
    [...(calls.find((c) => c.body.includes("contributionsCollection"))?.body ?? "").matchAll(/(y\d{4}): contributionsCollection\(from: \\"([^\\]+)\\", to: \\"([^\\]+)\\"/g)].map(
      (m) => [m[1], m[2], m[3]],
    );

  test("follows the last page to the oldest commit of the workflow file named in GITHUB_WORKFLOW_REF", async () => {
    const { impl, calls } = fakeFetch((url) =>
      url.includes("page=7")
        ? { body: commit("2025-12-20T09:30:00Z") }
        : {
            body: commit("2026-10-01T00:00:00Z"),
            link: '<https://api.github.com/repositories/1/commits?path=x&per_page=1&page=2>; rel="next", <https://api.github.com/repositories/1/commits?path=x&per_page=1&page=7>; rel="last"',
          },
    );
    await read(impl);
    assert.equal(calls[0].url, "https://api.github.com/repos/sam/sam/commits?path=.github%2Fworkflows%2Fpet.yml&per_page=1");
    assert.ok(calls[1].url.endsWith("page=7"));
  });

  test("sums one window per calendar year, the first starting when the workflow was added", async () => {
    const { impl, calls } = fakeFetch((url) =>
      url.includes("page=7")
        ? { body: commit("2025-12-20T09:30:00Z") }
        : { body: commit("2026-10-01T00:00:00Z"), link: '<https://api.github.com/x?page=7>; rel="last"' },
    );
    const reading = await read(impl);
    assert.equal(reading.sinceAdded, 8);
    assert.deepEqual(reading.addedAt, new Date("2025-12-20T09:30:00Z"));
    assert.deepEqual(windowsOf(calls), [
      ["y2025", "2025-12-20T09:30:00.000Z", "2025-12-31T23:59:59Z"],
      ["y2026", "2026-01-01T00:00:00Z", "2026-11-06T00:37:12.000Z"],
    ]);
  });

  test("a single commit has no link, and is the one", async () => {
    const { impl, calls } = fakeFetch(() => ({ body: commit("2026-11-02T10:00:00Z") }));
    const reading = await read(impl);
    assert.equal(reading.sinceAdded, 4);
    assert.deepEqual(reading.addedAt, new Date("2026-11-02T10:00:00Z"));
    assert.deepEqual(windowsOf(calls), [["y2026", "2026-11-02T10:00:00.000Z", "2026-11-06T00:37:12.000Z"]]);
  });

  test("no commits means contributions count from now, but the pool stays at the epoch", async () => {
    const { impl, calls } = fakeFetch(() => ({ body: [] }));
    const reading = await read(impl);
    assert.deepEqual(reading.addedAt, NOW);
    assert.deepEqual(reading.poolDate, new Date(POOL_EPOCH));
    assert.deepEqual(windowsOf(calls), [["y2026", NOW.toISOString(), NOW.toISOString()]]);
  });

  test("uses the author date, which survives a rebase that moves the committer date", async () => {
    const { impl } = fakeFetch(() => ({
      body: [{ commit: { author: { date: "2026-11-02T10:00:00Z" }, committer: { date: "2026-11-05T12:00:00Z" } } }],
    }));
    const reading = await read(impl);
    assert.deepEqual(reading.addedAt, new Date("2026-11-02T10:00:00Z"));
    assert.deepEqual(reading.poolDate, new Date("2026-11-02T10:00:00Z"));
  });

  test("falls back to the usual workflow path when there's no GITHUB_WORKFLOW_REF", async () => {
    const { impl, calls } = fakeFetch(() => ({ body: [] }));
    await read(impl, { GITHUB_REPOSITORY: "sam/sam" });
    assert.match(calls[0].url, /path=\.github%2Fworkflows%2Fcritter\.yml&/);
  });

  test("rejects when GitHub can't be read, so the existing critter stays", async () => {
    await assert.rejects(read(fakeFetch(() => ({ body: {}, status: 403 })).impl), /403/);
    await assert.rejects(read(fakeFetch(() => ({ body: [] })).impl, {}), /GITHUB_REPOSITORY/);
  });
});
