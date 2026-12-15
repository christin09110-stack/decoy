# Drill library rule (S3), frozen before any decoy was looked at by eye

Written 2026-12-15 before `s3_library.py` was run and before any candidate decoy's diff was read. Implements
PLAN-decoy.md §3.2. Changes after this point are logged at the bottom under "Deviations", with the reason; the rule
above that line is not edited.

Repository: `apache/kafka`, bare clone of `trunk` in `data-pipeline/raw/kafka.git`. HEAD = `trunk` at clone time
(sha recorded in LIBRARY.md). All git calls use `git --git-dir`.

Shared definitions (identical to `research/decoy/scripts/szz_select.py`):
- **Non-test source file:** path ends `.java` or `.scala` and contains none of `/test/`, `/tests/`, `test-common`,
  `jmh-benchmarks`, `/testFixtures/`.
- **Trivial line:** blank, only braces/brackets/parens/`;`/`,`, or starting with `import `, `//`, `*`, `/*`.
- **Source lines of a commit:** added + deleted lines in non-test source files from `git show --numstat --no-renames`.
- **Module:** first path segment (`clients`, `core`, `streams`, `connect`, `group-coordinator`, `raft`, `metadata`,
  `storage`, `server-common`, ...). A commit's module is the first segment of its non-test source files; if they span
  more than one module, the module with the most source lines (ties: alphabetical).
- **File count (all):** number of paths in `git show -M --name-only --format= <sha>` (every file, any type).
  **File count (source):** the non-test source files among them.

## Decoys

Start: the 120 rows of `research/decoy/data/selected.jsonl` (strict SZZ, unchanged; not relaxed). Filters, in order:

1. **Primary size:** `B_src_lines` ≤ 150.
2. **Approved:** `approved` is true in `research/decoy/data/scored.jsonl` (a non-author `APPROVED` review).
3. **Broken lines are B's own added lines:** for every broken line (`path_in_B`, `orig_line`), the line number is a
   `+` line on the new side of `git diff -U0 -M B^ B -- <path_in_B>` (B^ = first parent). Any broken line that is a
   context/pre-existing line in B fails the row.
4. **Small:** file count (all) ≤ 5. If fewer than 12 decoys survive this, the filter is applied to file count (source)
   instead, and LIBRARY.md says so.
5. **Hand check** (after 1–4, by one reader): read F's diff and B's diff; confirm in one line that the defect F fixed
   is visible in B's diff (a reviewer looking at B's diff alone could in principle have seen it). Fail if the defect
   needs code outside B's diff to be seen at all, or if F's change is not a fix of B's lines (refactor, test-only
   flake fix that does not change B's behaviour, etc.). Every rejection is listed in `REJECTED.md` with the reason.

Decoy record: B sha, PR number, subject, B date, module, files (all/source), source lines, F sha, KAFKA key, days from
B's commit date to F's commit date (squash-merge commit dates = merge dates), broken lines.

## Controls

Candidate commits: first-parent commits on trunk whose subject ends with `(#NNNNN)`, that have one parent, whose
subject does not contain "revert" (any case), and whose committer date is on or after 2019-01-01.

A candidate C is **eligible for decoy D** when all of these hold:

1. Same module as D.
2. Source lines within ±30% of D's source lines (`0.7·s ≤ c ≤ 1.3·s`, integers compared directly).
3. File count within ±1 of D's, on the same count basis used in decoy filter 4.
4. C has at least one non-trivial added line in a non-test source file, and **every** such line (new-side line
   numbers of `git diff -U0 --no-renames C^ C`) is still attributed to C by `git blame -w --porcelain HEAD -- <path>`
   (C's sha with that original line number appears in the blame). A file that no longer exists at that path at HEAD
   fails C.
5. C is not a B in `selected.jsonl`, and no later first-parent trunk commit message (subject or body) contains C's PR
   number as `#NNNNN` (word-bounded), C's 10-char sha prefix, or C's subject (catches reverts and "fix for #NNNNN").
6. C is not already used as a control for another decoy, and C is not itself a decoy.

**Draw (seed 20261216):** decoys are processed in order of B date (oldest first). One `random.Random(20261216)`
shuffles each decoy's candidate list (candidates passing 1–3 and 5–6, sorted by sha before the shuffle). Era-matched
candidates (committer date within 183 days of D's B date) are tried first, in shuffled order, then the rest in
shuffled order. Blame (check 4) is run on candidates in that order; the first two that pass are D's controls. This is
the same as drawing two from the eligible pool by seed, without blaming every commit in the module. If fewer than two
pass, D gets fewer controls and LIBRARY.md says so. Blame results at HEAD are cached per file.

Control record: sha, PR number, subject, date, module, files (all/source), source lines, which decoy it pairs with,
era-matched (yes/no), days from D's B date.

## Pass mark (spike S3)

PASS if ≥ 12 decoys survive the hand check and ≥ 24 controls are drawn. Otherwise FAIL, stated plainly in LIBRARY.md
(it is a project-switch trigger in the plan). The video candidate is the surviving decoy with the fewest changed lines
(all files, added + deleted), chosen by size only.

## Deviations

None adopted. After the frozen result (11 decoys, 19 controls: FAIL), a variant with file count on non-test
source files was computed for information only (`library/alt/`, described in LIBRARY.md). It is not the result.
