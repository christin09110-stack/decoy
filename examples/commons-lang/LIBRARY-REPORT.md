# Drill library: Apache Commons Lang

Built by `pnpm decoy-library` from `commons-lang.git (a bare clone of github.com/apache/commons-lang)` (HEAD at `fc5b3f6270ed`), with the rule Decoy's Kafka library uses (`data-pipeline/library/RULE.md`, strict SZZ from `data-pipeline/kafka_reviews/PREREG.md`).

## What it searched

- Fix commits: first-parent commits on `HEAD`, from 2013-01-01, whose subject matches `^\s*\[?(LANG-\d+)\]?`, and whose key is in the bug-key list (619 keys). One key per subject; reverts left out.
- Source files: `.java`, `.scala`, `.kt`, `.groovy`, `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.py`, `.go`, `.rb`, `.cs`, `.c`, `.cc`, `.cpp`, `.h`, `.hpp`, `.rs`, `.php`, `.swift`, outside test, fixture, example and benchmark paths.
- Approval: not checked (no review data given; pass `--github owner/repo` to read approvals with `gh`).
- Hand check: not applied; every decoy that passed filters 1-4 is in the library.

## Funnel: fixes to decoys

| Step | Count |
|---|---|
| first-parent commits in the window | 6214 |
| subjects naming more than one key (left out) | 218 |
| fix commits F | 284 |
| &nbsp;&nbsp;excluded: fixlines 0 | 155 |
| &nbsp;&nbsp;excluded: ambiguous multi B | 49 |
| &nbsp;&nbsp;excluded: B before 2013 | 20 |
| &nbsp;&nbsp;excluded: B already counted | 10 |
| &nbsp;&nbsp;excluded: fixlines gt30 | 5 |
| strict SZZ: one commit B wrote every line the fix changed | 45 |
| 1 primary size ≤150 src lines | 30 |
| 3 every broken line is a + line of B | 30 |
| 4 file count (all) ≤5 | 27 |
| (for reference) file count (all) ≤5 | 27 |
| (for reference) file count (src) ≤5 | 29 |

File-count basis: all files (RULE.md filter 4: 'all' when at least 12 decoys pass on it).

## Funnel: controls

| Step | Count |
|---|---|
| first-parent single-parent non-revert commits since 2013-01-01 | 5950 |
| not a B in selected.jsonl, not a decoy | 5911 |
| size/module/files candidates (sum over decoys) | 6643 |
| blamed | 398 |
| blame_fail | 344 |
| referenced_later | 271 |
| controls drawn | 54 |
| era-matched (within 183 days) | 22 |

## The library

27 decoys, 54 controls, **27 playable drills** (a drill is a decoy with two controls).

| Drill | Decoy | Key | Fixed after | Changed lines (all files) | Controls |
|---|---|---|---|---|---|
| 1 | `f9acb40b99` Adding Dmitry Katsubo's patch from , providing CharSequenceU | LANG-1545 | 2594 days | 41 | `aadbea734d`, `8eef2fc922` |
| 2 | `0942ef04f1` Fragments are wrong by 1 day when using fragment YEAR or MON | LANG-987 | 52 days | 18 | `e992a498d7`, `411fe13521` |
| 3 | `8f06368cd4` Make the write*Field impl match its in-line comment and not  | LANG-1847 | 4693 days | 6 | `c4ecd75ecd`, `c5d8c4f19a` |
| 4 | `64ef8a8022` DurationFormatUtils are not able to handle negative duration | LANG-1003 | 1 days | 37 | `cc94767e7e`, `36423bda1e` |
| 5 | `63f1d6b83b` StrSubstitutor.replaceSystemProperties does not work consist | LANG-1141 | 152 days | 72 | `bc91bedd45`, `5912b22133` |
| 6 | `35f1cc0027` PMD: Useless parentheses | LANG-771 | 3975 days | 10 | `5b67c26649`, `6bd90026ca` |
| 7 | `e8db7237a9` Extract logic for checking string representation of objects  | LANG-1374 | 978 days | 15 | `bdcc5a0502`, `fe60dcfd42` |
| 8 | `958029bdd4` Several predefined ISO FastDateFormats in DateFormatUtils ar | LANG-1002 | 98 days | 68 | `1af74dd837`, `f6de1337ae` |
| 9 | `0fe9685c8a` WordUtils.wrap: Customizable breakable characters (not just  | LANG-1397 | 660 days | 139 | `d388370830`, `df3e2715f4` |
| 10 | `c503d742f0` Better naming and java 6 specifics around handling a leading | LANG-1252 | 0 days | 188 | `4d053dc896`, `4c9d42c157` |
| 11 | `e4c72a5522` Change | LANG-1144 | 0 days | 12 | `eafeca4326`, `1286cc2371` |
| 12 | `dc53e49b4a` Multiple calls of org.apache.commons.lang3.concurrent.LazyIn | LANG-1144 | 1 days | 13 | `d05073e66d`, `8ff7ad37f3` |
| 13 | `f9cab271b3` Update Java requirement from Java 6 to 7 | LANG-1722 | 2600 days | 32 | `63eae72764`, `8248377515` |
| 14 | `bd7788b384` JsonToStringStyle: improve private constant name and remove  | LANG-1396 | 474 days | 9 | `e8d80db854`, `bdd674f7c6` |
| 15 | `dfecbe9709` Introduce some more local variables to make the code better  | LANG-1312 | 0 days | 20 | `76d30201fa`, `0b00e8de26` |
| 16 | `06aea7e74c` Fix unwrap StringIndexOutOfBoundsException | LANG-1610 | 450 days | 20 | `26ead6134a`, `f431d2eeb7` |
| 17 | `677604fb84` Change a Pattern to a static final field, for not letting it | LANG-1655 | 2306 days | 8 | `4b5f1cf57d`, `496eb10372` |
| 18 | `61c575afac` Remove redudant argument from substring call | LANG-1721 | 1234 days | 21 | `daa4193fb2`, `c10c62ed73` |
| 19 | `fb6a7e7788` MethodUtils.invokeMethod NullPointerException in case of nul | LANG-1694 | 799 days | 145 | `800f16d638`, `0c58cce21d` |
| 20 | `d33503042e` Better internal name. | LANG-1669 | 176 days | 4 | `7ab21126a0`, `66455cbaf8` |
| 21 | `3935fa2f19` Add ExceptionUtils.asRuntimeException(T), and deprecate reth | LANG-1726 | 79 days | 97 | `c8dc3121a2`, `45bec219d2` |
| 22 | `c4007c4a24` TypeUtils.toString(Type) StackOverflowError for an inner cla | LANG-1773 | 382 days | 43 | `17ceb435ed`, `666ad13656` |
| 23 | `55a9cb915a` Remove redundant syntax | LANG-1844 | 816 days | 12 | `dfe80aaca3`, `6e78b38f05` |
| 24 | `6597040866` Use getAllSuperclassesAndInterfaces() in getMatchingMethod() | LANG-1778 | 279 days | 11 | `739d626300`, `8a18a7e87e` |
| 25 | `6b2517c416` Use forEach() | LANG-1849 | 728 days | 13 | `7d56fe1095`, `5f1200c35e` |
| 26 | `3bd1625859` NumberUtils.isParsable() returns true for full width Unicode | LANG-1695 | 1 days | 71 | `ae28edfbdd`, `7489d6e213` |
| 27 | `bd247e45f3` Use String.format() | LANG-1843 | 261 days | 9 | `164b290d38`, `0cd12b1058` |

## Files

- `drill_set.json`: items (decoys and controls), unified diffs, fix diffs, broken lines, drills.
- `snapshots.b64.ts`: every file before and after each change, gzip + base64 (6,456,648 bytes).
- `MANIFEST.txt`: sha256 of every snapshot file.
- `work/`: the intermediate files (selected.jsonl, excluded.tsv, decoys.json, controls.json, blame cache).

Bundle it into both apps with `DECOY_LIBRARY=examples/commons-lang pnpm build`.
