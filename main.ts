// Ember Clash — the hand-in program for the make.fun bounty.
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node standard library only; deterministic: two runs write the same bytes.
// NOTE: never remove outDir itself — in the grader /output is a mounted
// directory and the process runs with a read-only root filesystem, so
// rmSync on the mount point fails with EPERM. Only clear the trees this
// program owns inside it (game/, screenshots/, dossier.json).
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const root = new URL('.', import.meta.url).pathname;

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function makeWritableRecursive(p: string): void {
  // Previous runs' copies carry the source tree's read-only modes
  // (files 0444, dirs 0555); deleting inside a 0555 directory fails, so
  // add owner-write to every file and directory before removing a tree.
  const st = lstatSync(p);
  chmodSync(p, st.mode | 0o200);
  if (st.isDirectory()) {
    for (const entry of readdirSync(p)) makeWritableRecursive(join(p, entry));
  }
}

function removeOwnedTree(p: string): void {
  if (!existsSync(p)) return;
  makeWritableRecursive(p);
  rmSync(p, { recursive: true, force: true });
}

function main(): void {
  // Clear only the trees this program owns; outDir itself is never removed.
  removeOwnedTree(join(outDir, 'game'));
  removeOwnedTree(join(outDir, 'screenshots'));
  if (existsSync(join(outDir, 'dossier.json'))) rmSync(join(outDir, 'dossier.json'), { force: true });
  mkdirSync(outDir, { recursive: true });
  const gameDir = join(root, 'game');
  const shotsDir = join(root, 'screenshots');
  if (!existsSync(gameDir)) throw new DossierError('main.ts: game/ is missing');
  if (!existsSync(shotsDir)) throw new DossierError('main.ts: screenshots/ is missing');
  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  makeWritableRecursive(join(outDir, 'game'));
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });
  makeWritableRecursive(join(outDir, 'screenshots'));
  const shotCount = readdirSync(shotsDir).filter((f) => !f.startsWith('.')).length;
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  // The dossier is the single source of truth for the entry: refuse a
  // silently corrupted write by parsing it back and checking its schema.
  const parsed = JSON.parse(new TextDecoder('utf-8').decode(dossier)) as { schema?: unknown };
  if (parsed.schema !== 'makefun/dossier/v1') {
    throw new DossierError('main.ts: dossier.json did not carry the expected schema marker');
  }
  console.log(`dossier written: ${dossier.length} bytes (${shotCount} screenshots)`);
}

try {
  main();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`DossierError: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
