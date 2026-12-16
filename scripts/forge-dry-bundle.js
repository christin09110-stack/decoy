// Bundles a Forge app the way `forge deploy` does, with the installed Forge CLI's own bundler and archiver, and
// uploads nothing. Prints the function archive's size and its largest files.
//   cd packages/bitbucket-app && node ../../scripts/forge-dry-bundle.js
'use strict';
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const cli_dir = () => {
  if (process.env.FORGE_CLI_DIR) return process.env.FORGE_CLI_DIR;
  const bin = fs.realpathSync(execSync('command -v forge', { shell: '/bin/bash' }).toString().trim());
  return bin.replace(/\/out\/bin\/cli\.js$/, '');
};

(async () => {
  const N = cli_dir();
  // Forge CLI 16 is ES modules and hands the runtime bundler a bundler factory; CLI 14 is CommonJS and hands it the
  // bundler itself. Both are loaded from the CLI's own install, so the bundle is the one `forge deploy` would make.
  const load = (p) => import(pathToFileURL(require.resolve(p, { paths: [N] })).href);
  const shared = await load('@forge/cli-shared');
  const bundler = await load('@forge/bundler');
  const { RuntimeBundler } = await import(pathToFileURL(path.join(N, 'out/deploy/packager/runtime-bundler.js')).href);
  const { makeArchiver } = await import(pathToFileURL(path.join(N, 'out/deploy/index.js')).href);
  const ui = new shared.CommandLineUI(() => false);
  const reader = new shared.FileSystemReader();
  const config = new shared.ConfigFile(reader, new shared.FileSystemWriter());
  const node = bundler.getNodeBundler(ui, bundler.getWrapperProvider({ fileSystemReader: reader }), config);
  const factory = RuntimeBundler.length >= 5 && /getBundler/.test(RuntimeBundler.toString()) ? async () => node : node;
  const rb = new RuntimeBundler((o) => makeArchiver({ logger: ui, ...o }), ui, factory, reader, config);
  const r = await rb.bundle(await config.getAppHandlers(), undefined, undefined, false);
  const zip = fs.statSync(r.runtimeArchivePath).size;
  const list = execSync(`unzip -l ${JSON.stringify(r.runtimeArchivePath)}`).toString().trim().split('\n').slice(3, -2);
  const files = list.map((l) => l.trim().split(/\s+/)).map((p) => ({ bytes: Number(p[0]), name: p[p.length - 1] })).sort((a, b) => b.bytes - a.bytes);
  console.log(JSON.stringify({ app: path.basename(process.cwd()), zip_bytes: zip, files: files.slice(0, 4) }, null, 1));
  fs.unlinkSync(r.runtimeArchivePath);
})().catch((e) => {
  console.error('forge-dry-bundle:', (e && e.stack) || e);
  process.exit(1);
});
