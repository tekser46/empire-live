/**
 * Saves a copy of the players' rules site (docs/kurallar.html) with the tables now in data/settings.json,
 * for sharing. The game server itself serves the live page at /kurallar.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rules as R } from '../packages/game-engine/src/index';
import { rulesPage } from '../apps/server/src/rules-page';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let settings: { prices?: unknown; units?: unknown; pace?: number } = {};
try {
  settings = JSON.parse(readFileSync(join(root, 'data', 'settings.json'), 'utf8'));
} catch {
  /* nothing changed in the panel: the standard tables */
}
const out = join(root, 'docs', 'kurallar.html');
writeFileSync(out, rulesPage(R.priceTable(settings.prices), R.unitStats(settings.units), settings.pace));
console.log(`Kurallar sitesinin kopyası yazıldı: ${out}`);
