// PENJAGA MERCUSUAR — program penyerahan (Node 22, pustaka standar saja).
// Menyalin game/ + screenshots/ ke /output (MAKEFUN_OUTPUT_DIR di luar grader)
// lalu menulis dossier.json dengan buildDossier dari vendor kit make.fun.
// Direktori output itu sendiri tidak pernah dihapus: grader me-mount direktori
// kosong di sana, jadi hanya anak-anaknya yang dibersihkan sebelum menyalin.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
for (const child of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(outputDir, child), { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Caps persis gerbang scorer: teks dossier 160 KiB, maks 4 screenshot @256 KiB,
// game/ maks 993 entri + 48 MiB, path maks 1000 byte.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log('dossier.json written to ' + outputDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: buildDossier menolak entri ini: ' + err.message);
  process.exitCode = 1;
}
