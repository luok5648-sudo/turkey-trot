// Turkey Trot — an entry for the turkey-run-game-01 bounty.
//
// The game is a side-scrolling auto-runner starring a turkey on the run.
// The bird sprints right by itself; the player only times two moves:
// Space to jump the fences, the ovens and the mud pits in its path, and
// Down to duck under the swinging carving knives. Corn picked up on the
// way scores points — 50 for a cob, 150 for a golden one — and the turkey
// has 3 lives. The farmer is always right behind: every hit and every mud
// patch lets him close the gap, and if he catches up the run is over.
// Survive 1500 metres and the turkey reaches the forest, which is the
// ESCAPED ending. Around the run there are title, score, caught and
// escaped screens, plus sound synthesized in the browser, no audio files.
// A seed in the URL makes a run play out identically every time, so the
// same seed always gives the same fences, knives and corn.
//
// What this file does: it stages the entry for the judge. It copies the
// playable game (game/) and its screenshots (screenshots/) into the
// output folder, then asks the vendored make.fun library to summarize the
// staged entry into dossier.json. Run it locally with, for example:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The folder this file lives in — the repository root.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));

// Where the staged entry goes: the grader's /output, or a local folder
// when MAKEFUN_OUTPUT_DIR is set for a test run.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the bounty scores against: the text budget, the screenshot
// limits, and the game size limits.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function stageFolder(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) {
    throw new Error(`staging ${name}/: no such folder beside main.ts`);
  }
  cpSync(from, join(outDir, name), { recursive: true });
}

mkdirSync(outDir, { recursive: true });
stageFolder('game');
stageFolder('screenshots');

const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);
