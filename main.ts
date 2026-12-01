// BAMBOO HOLLOW — hand-in entrypoint.
// Copy-pattern: this file ships the committed game/ and screenshots/
// trees into MAKEFUN_OUTPUT_DIR and writes the dossier the scorer reads.
// It never deletes the output directory itself, only refreshes the two
// trees it owns inside it.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });

for (const tree of ['game', 'screenshots']) {
  const src = join(root, tree);
  const dst = join(outDir, tree);
  if (existsSync(dst)) {
    // Remove only the tree we own — never outDir itself.
    rmSync(dst, { recursive: true, force: true });
  }
  cpSync(src, dst, { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
const bytes = Buffer.byteLength(dossier, 'utf8');
console.log('BAMBOO HOLLOW dossier written to', outDir, '(' + bytes + ' bytes)');
