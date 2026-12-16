# Result: the Kafka review measurement repeated on Apache Flink and Apache Spark

Pre-registered in `PREREG.md` (commit `6011d24`, before either repository was cloned). Selection:
`scripts/select_other.py`; review data: `scripts/fetch_reviews.py` (GitHub REST, cached); scoring:
`packages/core/scripts/measure_other.ts`, which calls the same `score_github_review` that reproduces the Kafka figure.
Re-score: `pnpm --filter @decoy/core run measure-other`. Per-row results: `RESULT.json`.

## Headline (primary set: approved, at most 150 non-test source lines)

| Project | Approved bug-introducing changes | No review comment within ±3 lines of the lines that broke | Wilson 95% |
|---|---|---|---|
| Apache Kafka (hand-checked) | 39 | **21** (53.8%) | 38.6–68.4 |
| Apache Kafka (automatic, same rule as below) | 39 | 23 (59.0%) | 43.4–72.9 |
| **Apache Flink** (automatic) | 20 | **14** (70.0%) | 48.1–85.5 |
| **Apache Spark** (automatic) | 130 | **83** (63.8%) | 55.3–71.6 |

All sizes: Flink 57 of 78 (73.1%, Wilson 95% 62.3–81.7); Spark 172 of 252 (68.3%, Wilson 95% 62.3–73.7).

Approved with no inline review comment at all (primary set): Flink 6 of 20, Spark 28 of 130.

## Funnels

| Step | Flink | Spark |
|---|---|---|
| First-parent commits on master, 2023–2024 | 3769 | 7875 |
| Fix commits for a Jira Bug (candidates) | 821 | 1133 |
| Excluded: no blameable fix line / more than 30 | 362 / 52 | 441 / 31 |
| Excluded: fix lines blame to more than one commit | 198 | 309 |
| Excluded: B has no pull request number | 107 | 1 |
| Excluded: B before 2019 / merge or revert / already counted | 6 / 0 / 7 | 44 / 6 / 25 |
| **Selected bug-introducing pull requests** | **89** | **276** |
| of which ≤ 150 source lines | 20 | 143 |
| of which approved by a non-author | 20 | 130 |

## Reading it

- Flink's figure rests on 20 changes, so its interval is wide (48–86%). Spark's 130 make it the tightest of the three.
- These two are automatic only. On Kafka the hand-check moved the figure from 23 to 21 of 39, i.e. the automatic rule
  slightly over-counted misses there; expect similar small shifts here. No hand-check was pre-registered for these runs.
- The rule counts any comment within three lines as a catch, typo notes included, so each figure is a floor on
  "review said nothing about what broke".

## Deviations from PREREG
1. Review data for the first 89 Flink and about 320 Spark pull requests was fetched with a different authenticated
   GitHub account from the same machine before the fetch was switched to the project's own account. The data is
   public and identical either way; no figure is affected.

## Library batches (secondary)
Applying the library's automatic filters 1–4 (`data-pipeline/library/RULE.md`) to Flink's primary set leaves 10
candidates. The hand check and control draw have not been run, so no Flink or Spark drill is playable yet.
