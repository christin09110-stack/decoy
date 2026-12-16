# Example: a drill library from Apache Commons Lang

`pnpm decoy-library` run on `github.com/apache/commons-lang` (HEAD `fc5b3f6270ed`), with fix commits keyed by Apache
Jira LANG issues of type Bug, resolution Fixed (`lang_bug_keys.txt`, 619 keys from the public Jira search API), the
same way Kafka's library uses KAFKA keys. Funnel and drills: `LIBRARY-REPORT.md`.

Committed here: `LIBRARY-REPORT.md`, `drill_set.json`, `MANIFEST.txt`, `lang_bug_keys.txt`. The file snapshots
(`snapshots.b64.ts`, 6.5 MB) are left out; regenerate the whole library with:

```bash
git clone --bare https://github.com/apache/commons-lang.git /tmp/commons-lang.git
pnpm decoy-library --repo /tmp/commons-lang.git --name "Apache Commons Lang" \
  --fix-pattern '^\s*\[?(LANG-\d+)\]?' --bug-keys examples/commons-lang/lang_bug_keys.txt \
  --since 2013-01-01 --b-since 2013-01-01 \
  --issue-url 'https://issues.apache.org/jira/browse/{key}' \
  --commit-url 'https://github.com/apache/commons-lang/commit/{sha}' \
  --pr-url 'https://github.com/apache/commons-lang/pull/{pr}' \
  --out examples/commons-lang
DECOY_LIBRARY=examples/commons-lang pnpm build
```

A later HEAD can change the controls (check 4 blames at HEAD) and add newer fixes.

The default build carries this library next to Kafka's (all 27 drills): `packages/core/libraries/commons-lang` is this
output, added with

```bash
node packages/core/scripts/bundle_library.js <out dir> commons-lang commons-lang-sandbox packages/core/libraries/commons-lang/NOTICE
```

which checks every snapshot against `MANIFEST.txt`, sets the sandbox repository and licence notice in the drill set's
`library` block, and re-packs the snapshots with brotli (6.46 MB gzip+base64 to 0.73 MB).
