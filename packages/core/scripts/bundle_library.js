// Adds a `pnpm decoy-library` output to the default build as an extra library (packages/core/libraries/<id>).
//   node scripts/bundle_library.js <library dir> <id> <sandbox repo> [NOTICE file]
// The library is checked the same way DECOY_LIBRARY checks one (every snapshot against MANIFEST.txt). Its snapshots
// are re-packed from gzip to brotli with a 16 MB window: the same Java files recur across a library's commits, and
// gzip's 32 KB window can't see that (Commons Lang: 4.8 MB gzip, 0.55 MB brotli). The drill set is copied as built,
// with the sandbox repository and the licence notice set in its `library` block.
'use strict';
const fs = require('fs');
const path = require('path');
const { brotliCompressSync, constants } = require('zlib');
const { read_library, find_dir } = require('./use_library');

const BROTLI = { params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_LGWIN]: 24 } };

const main = () => {
  const [given, id, sandbox, notice_file] = process.argv.slice(2);
  if (!given || !id || !sandbox) throw new Error('usage: bundle_library.js <library dir> <id> <sandbox repo> [NOTICE file]');
  const dir = find_dir(given);
  const lib = read_library(dir);
  const { gunzipSync } = require('zlib');
  const raw = gunzipSync(Buffer.from(lib.b64, 'base64'));
  const br64 = brotliCompressSync(raw, BROTLI).toString('base64');
  const notice = notice_file ? fs.readFileSync(find_dir(notice_file), 'utf8') : undefined;
  const ds = { ...lib.ds, library: { ...lib.ds.library, sandbox_repo: sandbox, ...(notice ? { notice } : {}) } };
  const out = path.join(__dirname, '..', 'libraries', id);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'drill_set.json'), `${JSON.stringify(ds, null, 1)}\n`);
  fs.writeFileSync(path.join(out, 'snapshots.br64.ts'), `// Built by packages/core/scripts/bundle_library.js from a pnpm decoy-library output. Brotli + base64.\nexport const snapshots_br64 = '${br64}';\n`);
  fs.copyFileSync(path.join(dir, 'MANIFEST.txt'), path.join(out, 'MANIFEST.txt'));
  if (notice) fs.writeFileSync(path.join(out, 'NOTICE'), notice);
  console.log(`${id}: ${ds.batches.length} drills, snapshots ${(raw.length / 1e6).toFixed(1)} MB raw, ${(lib.b64.length / 1e6).toFixed(2)} MB gzip+base64, ${(br64.length / 1e6).toFixed(2)} MB brotli+base64 -> ${out}`);
};

try {
  main();
} catch (e) {
  console.error(`bundle_library: ${e.message}`);
  process.exit(1);
}
