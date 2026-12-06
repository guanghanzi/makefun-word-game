// Word Café — main.ts, the hand-in program.
// Runs on Node 22 with the standard library only. It copies game/ and
// screenshots/ from beside this file into the output directory and writes
// dossier.json there with make.fun's own buildDossier library
// (vendor/makefun-game.ts, copied unchanged from the kit), under the gate's
// caps from the competition's RULES.txt.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's caps (RULES.txt, "The gate"): the dossier text is capped at
// 160 KiB; screenshots are at most 4 files of at most 256 KiB each; game/
// holds at most 993 entries and 48 MiB, with no path over 1,000 bytes.
const caps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log(`main.ts: wrote dossier.json (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
