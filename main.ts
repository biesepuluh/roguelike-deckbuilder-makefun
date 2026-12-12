// Emberfall Deck — make.fun courier (Node 22+, standard library only).
// Copies game/ and screenshots/ into the output directory and writes dossier.json
// using the official kit library in vendor/makefun-game.ts.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — the game cannot be packaged.');
  process.exit(1);
}

try {
  mkdirSync(outDir, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    rmSync(join(outDir, name), { recursive: true, force: true });
    cpSync(join(here, name), join(outDir, name), { recursive: true });
  }
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
  } else {
    console.error(`main.ts: packaging failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exit(1);
}
