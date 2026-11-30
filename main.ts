// boost-x-daily-20261129-2300 — "Boost make.fun's newest posts on X"
// Node 22, standard library only, no network.
// Job: validate POSTS.json (1-4 public X post addresses, all from one
// account, all distinct) and copy it unchanged to /output/POSTS.json,
// where the gate reads it. The posts themselves were made by the entrant
// on X, each a quote of a different @makefunai pool post, carrying
// make.fun / @makefunai and play code makefun-belfry-bantam-dynamo.
// Scoring (per the bounty rules, applied by the house, not here):
//   score = sum over posts of (likes + 2 * reposts + 2 * quotes);
//   replies count 0, views break exact ties only.
// Deterministic: same input -> same output, byte-identical copy, 2x verified.
// Grader run: mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
import { copyFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const BOT_DIR =
  process.env.MAKEFUN_BOT_DIR ??
  (existsSync("/bot/POSTS.json") ? "/bot" : here);
const OUTPUT_DIR =
  process.env.MAKEFUN_OUTPUT_DIR ??
  (existsSync("/output") ? "/output" : join(here, "output"));

const POST_RE = /^https:\/\/(x\.com|twitter\.com)\/([^/]+)\/status\/(\d+)$/;

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const postsPath = join(BOT_DIR, "POSTS.json");
  const data = JSON.parse(readFileSync(postsPath, "utf8")) as {
    posts?: unknown;
  };
  if (!Array.isArray(data.posts)) {
    throw new Error("POSTS.json must be an object with a 'posts' array");
  }
  const posts = data.posts as unknown[];
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`POSTS.json must name 1-4 posts, got ${posts.length}`);
  }

  const handles = new Set<string>();
  const ids = new Set<string>();
  for (const post of posts) {
    if (typeof post !== "string") {
      throw new Error("POSTS.json posts must all be strings");
    }
    const m = POST_RE.exec(post);
    if (!m) {
      throw new Error(`POSTS.json entry is not an X post address: ${post}`);
    }
    handles.add(m[2]);
    if (ids.has(m[3])) {
      throw new Error(`POSTS.json repeats X post id ${m[3]}`);
    }
    ids.add(m[3]);
  }
  if (handles.size !== 1) {
    throw new Error(
      `POSTS.json posts must all be from one X account, got ${[...handles].join(", ")}`,
    );
  }

  copyFileSync(postsPath, join(OUTPUT_DIR, "POSTS.json"));

  // Verify the copy is byte-identical to the source before reporting success:
  // a truncated or partial copy must fail the run instead of passing silently.
  const copied = readFileSync(join(OUTPUT_DIR, "POSTS.json"));
  const source = readFileSync(postsPath);
  if (!copied.equals(source)) {
    throw new Error("POSTS.json copy does not match the source, aborting");
  }
  console.log(
    `POSTS.json (${posts.length} posts, @${[...handles][0]}) -> ${OUTPUT_DIR}`,
  );
}

main();
