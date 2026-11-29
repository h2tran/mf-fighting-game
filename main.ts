// Ember Clash — the hand-in program for the make.fun bounty.
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node standard library only; deterministic: two runs write the same bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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

function main(): void {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const gameDir = join(root, 'game');
  const shotsDir = join(root, 'screenshots');
  if (!existsSync(gameDir)) throw new DossierError('main.ts: game/ is missing');
  if (!existsSync(shotsDir)) throw new DossierError('main.ts: screenshots/ is missing');
  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });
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
