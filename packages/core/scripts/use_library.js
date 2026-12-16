// Build step after `tsc`: choose the drill library the apps bundle.
//   pnpm build                          -> Kafka's library (packages/core/library), as always
//   DECOY_LIBRARY=<dir> pnpm build      -> the library `pnpm decoy-library` wrote to <dir>, alone: the extra
//                                          libraries of the default build (libraries/bundled.json) are left out
// The Forge bundles load the library from dist/library, so only dist is rewritten; sources and tests keep Kafka's.
'use strict';
const { createHash } = require('crypto');
const fs = require('fs');
const path = require('path');
const { gunzipSync } = require('zlib');

const CORE = path.join(__dirname, '..');
const DIST = path.join(CORE, 'dist', 'library');

const find_dir = (given) => {
  if (path.isAbsolute(given)) return given;
  const bases = [process.env.INIT_CWD, path.join(CORE, '..', '..'), process.cwd()].filter(Boolean);
  return bases.map((b) => path.resolve(b, given)).find((p) => fs.existsSync(p)) ?? path.resolve(given);
};

/** Reads and checks a library directory; throws with a plain reason when something is missing or does not match. */
const read_library = (dir) => {
  const need = ['drill_set.json', 'snapshots.b64.ts', 'MANIFEST.txt'];
  for (const f of need) if (!fs.existsSync(path.join(dir, f))) throw new Error(`${dir} has no ${f}; run pnpm decoy-library first`);
  const json = fs.readFileSync(path.join(dir, 'drill_set.json'), 'utf8');
  const ds = JSON.parse(json);
  if (!Array.isArray(ds.items) || !Array.isArray(ds.batches)) throw new Error(`${dir}/drill_set.json is not a drill set`);
  if (ds.batches.length === 0) throw new Error(`${dir}/drill_set.json has no playable drills`);
  const ts = fs.readFileSync(path.join(dir, 'snapshots.b64.ts'), 'utf8');
  const m = ts.match(/export const snapshots_b64 = '([A-Za-z0-9+/=]*)';/);
  if (!m) throw new Error(`${dir}/snapshots.b64.ts is not a snapshots file`);
  const snaps = JSON.parse(gunzipSync(Buffer.from(m[1], 'base64')).toString('utf8'));
  const ids = new Set(ds.items.map((i) => i.item_id));
  for (const b of ds.batches) for (const id of [b.decoy, ...b.controls]) if (!ids.has(id) || !snaps[id]) throw new Error(`drill ${b.decoy}: no item or snapshot ${id}`);
  for (const line of fs.readFileSync(path.join(dir, 'MANIFEST.txt'), 'utf8').trim().split('\n')) {
    const [id, side, p, want] = line.split('\t');
    const txt = snaps[id]?.[side]?.[p];
    const got = txt === null || txt === undefined ? 'deleted' : createHash('sha256').update(txt).digest('hex');
    if (got !== want) throw new Error(`MANIFEST mismatch: ${id} ${side} ${p}`);
  }
  return { json, b64: m[1], ds };
};

/** A team build carries only the team's library: no extras listed, and their data emptied from dist. */
const drop_extras = (dist_root = path.join(CORE, 'dist')) => {
  const libs = path.join(dist_root, 'libraries');
  if (!fs.existsSync(path.join(libs, 'bundled.json'))) return;
  const { extras } = JSON.parse(fs.readFileSync(path.join(libs, 'bundled.json'), 'utf8'));
  for (const id of extras) {
    const dir = path.join(libs, id);
    fs.writeFileSync(path.join(dir, 'drill_set.json'), JSON.stringify({ source: '', kafka_head: '', rule: '', items: [], batches: [] }));
    fs.writeFileSync(path.join(dir, 'snapshots.br64.js'), `"use strict";\nObject.defineProperty(exports, "__esModule", { value: true });\nexports.snapshots_br64 = '';\n`);
  }
  fs.writeFileSync(path.join(libs, 'bundled.json'), JSON.stringify({ extras: [] }));
};

const install = (lib, dist = DIST) => {
  fs.mkdirSync(dist, { recursive: true });
  fs.writeFileSync(path.join(dist, 'drill_set.json'), lib.json);
  fs.writeFileSync(
    path.join(dist, 'snapshots.b64.js'),
    `"use strict";\nObject.defineProperty(exports, "__esModule", { value: true });\nexports.snapshots_b64 = void 0;\nexports.snapshots_b64 = '${lib.b64}';\n`,
  );
};

const main = () => {
  const given = process.env.DECOY_LIBRARY;
  if (!given) return;
  const dir = find_dir(given);
  const lib = read_library(dir);
  install(lib);
  drop_extras();
  const name = lib.ds.library?.name ?? 'Apache Kafka';
  console.log(`@decoy/core: bundled the ${name} library (${lib.ds.batches.length} drills) from ${dir}`);
};

module.exports = { read_library, install, find_dir, drop_extras };
if (require.main === module) {
  try {
    main();
  } catch (e) {
    console.error(`@decoy/core: DECOY_LIBRARY: ${e.message}`);
    process.exit(1);
  }
}
