// main.ts — Stormbreak Isle hand-in entrypoint (written by hand in this session).
// Copy-pattern only: copy the finished game/ and screenshots/ next to this file
// into MAKEFUN_OUTPUT_DIR, then ask the kit vendor to build the dossier.
// This file never renders the game and never touches the network.
import { cp, mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function copyTree(src: string, dst: string): Promise<void> {
  await mkdir(dst, { recursive: true });
  for (const entry of await readdir(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dst, entry.name);
    if (entry.isDirectory()) await copyTree(from, to);
    else await cp(from, to);
  }
}

async function main(): Promise<void> {
  const gameSrc = join(here, 'game');
  const shotsSrc = join(here, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/ missing next to main.ts');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/ missing next to main.ts');
  await mkdir(outDir, { recursive: true });
  await copyTree(gameSrc, join(outDir, 'game'));
  await copyTree(shotsSrc, join(outDir, 'screenshots'));
  const dossier = buildDossier(outDir, caps);
  await writeFile(join(outDir, 'dossier.json'), dossier);
  console.log('dossier written to ' + join(outDir, 'dossier.json'));
}

try {
  await main();
} catch (err) {
  const e = err as Error;
  console.error(e.message);
  process.exit(1);
}
