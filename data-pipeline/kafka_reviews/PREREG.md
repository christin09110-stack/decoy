# Decoy fix 1: pre-registration of the Kafka miss-rate measurement

Written 2026-12-15, **before any PR review data was fetched or counted**. The git clone of `apache/kafka` (trunk)
was started at the same time as this file was written; no blame, no PR, no review comment had been looked at.
This file is not edited after the run starts. Any deviation is logged in `RESULT.md` under "Deviations", with the reason.

## Question

Of the merged `apache/kafka` changes that later needed a bug fix, how many were approved and merged with **no review
comment on the lines the later fix changed**?

## Data sources (all public)

- Apache Jira, project KAFKA, REST `issues.apache.org/jira/rest/api/2/search` (issue type and resolution only).
- `github.com/apache/kafka` git history, branch `trunk` (local bare clone, `git blame`).
- GitHub REST API: `GET /repos/apache/kafka/pulls/{n}`, `/pulls/{n}/reviews`, `/pulls/{n}/comments`.

## Selection rule (fixed now)

1. **Fix commits F.** First-parent commits on `trunk` with committer date from 2023-01-01 to 2024-12-31 inclusive whose
   subject line starts with `KAFKA-NNNNN` (one key only in the subject) and whose key is, in Apache Jira, issue type
   **Bug** with resolution **Fixed**. Reverts (subject contains "Revert") are excluded.
2. **Fix lines.** In F, the lines deleted or modified (the `-` side of `git diff F^ F -U0`) in **non-test source files**:
   path ends in `.java` or `.scala`, and the path does not contain `/test/`, `/tests/`, `test-common`, `jmh-benchmarks`
   or `/testFixtures/`. Lines that are blank, only braces/parentheses, `import` lines, or start with `//`, `*`, `/*` are
   ignored. F must have **1 to 30** such fix lines; otherwise F is excluded (pure additions cannot be blamed; very
   large fixes are not precise).
3. **Bug-introducing commit B (strict SZZ).** `git blame -w F^ -- <file>` for each fix line. B is accepted only if
   **every** fix line in F blames to the **same single commit B**. Otherwise F is excluded ("ambiguous").
4. **B must be a reviewed GitHub PR.** B's subject ends with `(#NNNNN)` (Kafka's squash-merge convention), B is not a
   revert, and B's committer date is 2019-01-01 or later. One B is counted once even if several F point to it
   (first F by date wins).
5. **Size cap (primary set).** B changes **at most 150 lines** (added + deleted) in non-test source files as defined in
   step 2. B with more go to a secondary "all sizes" set, reported separately and never as the headline.

## Outcome (fixed now)

For each selected B, using PR #NNNNN:

- **Approved:** the PR has at least one review with state `APPROVED` from someone other than the PR author. Merged is
  given (B is on trunk). Both "merged" and "approved" denominators are reported.
- **Broken lines:** the fix lines from step 2, mapped to their line numbers **in B** (blame's original line number).
- **Comment on the broken lines (a "hit"):** an inline review comment (`/pulls/{n}/comments`, any reply in a thread
  counts as part of that thread) by anyone other than the PR author, on the same file path as a broken line, whose line
  span (`start_line`/`original_start_line` to `line`/`original_line`, current values preferred, original values when
  current is null) comes within **±3 lines** of any broken line's line number in B.
- **Miss:** no such comment.
- Secondary, reported but not headline: (a) B's PR had **no inline review comment at all** from a non-author, (b) no
  inline non-author comment anywhere in the files that contain the broken lines.

Known approximation, accepted in advance: a comment made on an earlier PR revision is anchored to that revision's
line numbers, so it may sit a few lines off B's final numbering. The ±3 window absorbs small shifts. **Every hit and a
random 10 misses (seed 20261215) are hand-checked** by reading the comment and the diff hunk; the hand-check result
overrides the automatic call, and every override is listed in RESULT.md.

## Headline wording, fixed now

"Apache Kafka reviewers approved **N of M** changes that later needed a bug fix without a comment on the lines that
broke." N = misses among approved B in the primary set; M = approved B in the primary set. If M < 20 the figure is
reported as too small to lead with, and the build plan falls back to the published effects (E2, E3, E3b).

## Stopping and time box

One pass. No re-running with a different window, cap or tolerance to improve the number. If the time box (about 20
minutes) runs out, whatever has been fully scored is reported with its M, and the unscored remainder is stated.
