/**
 * Write docs/hado-redirects.csv in the format HadoSEO's bulk import accepts:
 *
 *   source,destination,type,status_code,notes
 *
 * Rows come from LEGACY_REDIRECTS and TEMPORARY_REDIRECTS, so the canonical
 * map stays the single source of truth — do not hand-edit the CSV. The two shop
 * rows are appended by hand because they leave this domain and so have no
 * canonical route to derive from.
 *
 * Run with: npm run redirects:hado
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { LEGACY_REDIRECTS, TEMPORARY_REDIRECTS } from '../src/lib/canonical-map.js';

/** Explanations shown in the Hado dashboard. Anything unlisted gets the default. */
const NOTES = {
  '/index.html': 'Old server default document',
  '/DependancyHelp': 'Old camel-case link still in print material',
  '/WorkforceDevelopment': 'Old camel-case link',
  '/donate/monthly': 'Retired recurring giving page',
  '/vehicle-donation-form': 'Pre-migration .org form',
  '/freedom-classic': 'Pre-migration .org event page',
};
const DEFAULT_NOTE = 'Pre-migration .org page';

/** Redirects that leave mercyhouseatc.com entirely. */
const EXTERNAL = [
  {
    source: '/superthrift',
    destination: 'https://mercyhouseatc.superthriftdeals.org',
    notes: 'Shop lives on its own subdomain',
  },
  {
    source: '/thrift-store',
    destination: 'https://mercyhouseatc.superthriftdeals.org',
    notes: 'Was prerendering the shop page under our URL',
  },
];

const internal = Object.entries(LEGACY_REDIRECTS).map(([source, destination]) => ({
  source,
  destination,
  notes: NOTES[source] || DEFAULT_NOTE,
}));

const temporary = Object.entries(TEMPORARY_REDIRECTS).map(([source, destination]) => ({
  source,
  destination,
  status: 302,
  notes: 'Program overview offline pending approved copy',
}));

const rows = [...internal, ...temporary, ...EXTERNAL].map(
  ({ source, destination, status = 301, notes }) => `${source},${destination},redirect,${status},${notes}`
);

const csv = ['source,destination,type,status_code,notes', ...rows].join('\n') + '\n';
const outPath = resolve(dirname(fileURLToPath(import.meta.url)), '../docs/hado-redirects.csv');

writeFileSync(outPath, csv, 'utf8');
console.log(`hado-redirects.csv written — ${rows.length} rules`);