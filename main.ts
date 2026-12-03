// Rhyme Rush — the hand-in program.
//
// This file hands the game to make.fun. It copies game/ and screenshots/
// from this repository into the output directory and writes the dossier
// there, using buildDossier from the dossier house's library in
// vendor/makefun-game.ts.
//
// The grader runs this file with Node 22 in a fresh container: the
// repository is mounted read-only, the output directory is writable,
// there is no network, and the run has a few seconds. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output.
//
// What the dossier must hold is fixed by the competition's gate: the
// source text is capped at 160 KiB, at most four screenshots of at most
// 256 KiB each, game/ at most 993 files and directories and 48 MiB in
// all, and every game path at most 1,000 bytes. Those caps are passed to
// buildDossier below, so the dossier this program writes is exactly the
// one the gate scorer rebuilds from the output directory and compares
// byte for byte.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is the directory this file lives in: main.ts sits
// at the root of the repository, so its own directory is the root.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The grader hands the program its output directory through the
// environment; without it, /output is the platform's own directory.
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The gate's caps, in bytes: 160 KiB of source text, four screenshots of
// 256 KiB each, 993 game entries totalling 48 MiB, paths of 1,000 bytes.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// A hand-in is three things in the output directory: a copy of game/, a
// copy of screenshots/, and the dossier.json built from them.
const HAND_IN = ['game', 'screenshots'] as const;

function clearPreviousHandIn(dir: string): void {
  // Clear only the artifacts this program writes, never the output
  // directory itself: the grader mounts that directory, and removing it
  // fails the run.
  for (const name of [...HAND_IN, 'dossier.json']) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyHandIn(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  clearPreviousHandIn(to);
  for (const name of HAND_IN) {
    cpSync(join(from, name), join(to, name), { recursive: true });
  }
}

function handIn(): void {
  copyHandIn(repoRoot, outputDir);
  // The hand-in is useless without the page itself: refuse to write a
  // dossier for an output that lost its index.html on the way.
  if (!existsSync(join(outputDir, 'game', 'index.html'))) {
    throw new Error('hand-in failed: game/index.html did not land in the output directory');
  }
  // Build the dossier from the output directory, after the copies land:
  // the dossier then describes exactly what was handed in, and the gate
  // scorer rebuilds it from the same files.
  const dossier = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Rhyme Rush handed in to ${outputDir}`);
  console.log(`  game/ and screenshots/ copied from ${repoRoot}`);
  console.log(`  dossier.json: ${dossier.length} bytes`);
}

try {
  handIn();
} catch (error) {
  console.error(`hand-in failed: ${(error as Error).message}`);
  process.exit(1);
}
