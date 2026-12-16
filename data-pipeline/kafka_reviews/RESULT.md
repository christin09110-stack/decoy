# Decoy fix 1: Kafka miss-rate result (run 2026-12-15)

Rule: `PREREG.md` (written before any review data was fetched). Scripts: `scripts/szz_select.py`,
`scripts/score_reviews.py`, `scripts/prefetch.py` (cache warm-up only), `scripts/summarize.py`.
Data: `data/selected.jsonl` (120 B), `data/scored.jsonl`, `data/summary.json`, `data/select_stats.json`,
`data/excluded.tsv`, raw GitHub responses in `data/gh/`. Kafka trunk cloned 2026-12-15.

## Selection funnel
2,662 first-parent trunk commits in 2023–2024 start with a KAFKA key; **593** are single-key, non-revert fixes of Jira
issues of type Bug, resolution Fixed. Excluded: 172 with no blameable non-test source line, 52 with > 30, 206 ambiguous
(fix lines blame to more than one commit), 24 whose B has no `(#NNNNN)`, 2 B before 2019, 2 B merge/revert, 15 B already
counted (24 multi-key and 2 reverts were dropped before the candidate count). **120 bug-introducing PRs selected**; 41
are ≤ 150 non-test source lines (primary set).

## Result

| Set | Approved by a non-author | No comment within ±3 lines of the lines the fix changed | % | Wilson 95% |
|---|---|---|---|---|
| **Primary (≤ 150 lines), headline** | **39** | **23** | **59.0%** | 43.4–72.9 |
| All sizes (secondary) | 109 | 67 | 61.5% | 52.1–70.1 |

Secondary (primary set, approved): 5 of 39 had no inline comment from any reviewer at all; 12 of 39 had none anywhere in
the files that later broke. Merged-denominator figures: 25 of 41 (primary), 75 of 120 (all).

**Headline (PREREG wording):** "Apache Kafka reviewers approved **23 of 39** changes that later needed a bug fix without a
comment on the lines that broke." M = 39 ≥ 20, so it may lead.

## How generous the hit rule is (read before quoting)
The rule counts *any* non-author inline comment within ±3 lines as a hit, including on the left (old) side. A first look
at the 16 primary hits shows most are not about the bug: typo fixes ("bypass => bypasses"), naming, "use the constant",
"nit: ArrayList size". So 59% is a **floor** on "review said nothing about what broke", not an estimate of it. A stricter
"the comment pointed at the defect" reading would raise the figure; that is not the pre-registered measure and is not
claimed.

## Hand-check status (PREREG requirement)
**Not yet done inside the time box.** `data/handcheck.md` holds all 45 automatic hits and the 10 seeded misses
(seed 20261215). The hand-check checks anchoring only (did the comment really sit on those lines in B?). It is spike S4
on Wed 16; the headline is not used in judge copy until it is done and any overrides are listed here.

## Deviations from PREREG (none change the rule)
1. `gh` on this machine lacks `--slurp`; pagination was re-implemented by concatenating pages. No effect on the rule.
2. Bug keys came from a Jira query of Bugs resolved on or after 2022-10-01 (covers every fix committed 2023–2024 unless
   the issue was resolved before its fix was committed). 1,471 keys.
3. A second, cached scoring pass was run because the first started before selection finished; the output file is the
   complete 120-row run. Numbers above come from the complete run only.
