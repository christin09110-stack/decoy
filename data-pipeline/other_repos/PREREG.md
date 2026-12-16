# Pre-registration: the Kafka review measurement, repeated on Apache Flink and Apache Spark

Written 2026-12-16, **before either repository was cloned and before any of their review data was fetched**. Nothing
about Flink's or Spark's history, pull requests or reviews has been looked at. This file is not edited after the run
starts; deviations go in RESULT.md under "Deviations", with the reason.

## Question (same as Kafka)

Of the merged changes that later needed a bug fix, how many were approved with **no review comment within three lines
of the lines the later fix changed**?

## Repositories

- **Apache Flink** (`github.com/apache/flink`, branch `master`, Jira project `FLINK`).
- **Apache Spark** (`github.com/apache/spark`, branch `master`, Jira project `SPARK`).

Chosen before looking at them because they are large, reviewed on GitHub pull requests, and link fixes to Jira keys in
the commit subject, which is what the Kafka pipeline needs. If a repository cannot be cloned or its commits cannot be
matched to pull requests at all, it is reported as "not measured" with the reason; no third repository is substituted
after seeing results.

## Rule: identical to `data-pipeline/kafka_reviews/PREREG.md`, with only these substitutions

1. **Fix commits F:** first-parent commits on `master` with committer date 2023-01-01 to 2024-12-31 inclusive whose
   subject starts with exactly one Jira key of the project, optionally in square brackets (`[FLINK-123]`,
   `[SPARK-123]`), and whose key is, in Apache Jira, issue type **Bug** with resolution **Fixed**, resolved on or after
   2022-10-01. Reverts excluded. (Kafka: subject starts with `KAFKA-NNNNN`.)
2. **Fix lines:** unchanged (non-test `.java` / `.scala` lines deleted or changed by F; same test-path and trivial-line
   definitions; 1 to 30 fix lines).
3. **Strict SZZ:** unchanged (every fix line blames, with `git blame -w F^`, to one single commit B).
4. **B must be a reviewed GitHub pull request:** B's pull request number is taken from, in this order, a subject ending
   `(#NNNNN)`, or a body line `Closes #NNNNN` or `This closes #NNNNN` (Spark's and Flink's merge conventions). B has one
   parent, is not a revert, and is dated 2019-01-01 or later. One B counted once (first F by date wins).
5. **Primary set:** B changes at most 150 non-test source lines. Larger B go to an "all sizes" set, reported
   separately and never as the headline.

## Outcome (unchanged)

Approved = at least one `APPROVED` review by someone other than the PR author. Hit = an inline review comment by
anyone other than the author, any reply counting as its thread, whose line span (current values preferred, original
values when current is null) comes within ±3 lines of a broken line's number in B. Same scoring code as Kafka
(`packages/core/src/kafka.ts`, `score_github_review`).

Reported per repository: approved primary-set B; of those, how many had no hit (N of M, with a Wilson 95% interval);
the all-sizes figures; and the funnel.

**Difference from Kafka, fixed now:** these runs are **automatic only**. Kafka's figure was also hand-checked (which
moved it from 23 of 39 to 21 of 39); there is no hand-check here, and the results say so. If a figure is less
striking than Kafka's, it is reported the same way.

## Library batches (secondary)

If time allows, the frozen library rule (`data-pipeline/library/RULE.md`) is applied unchanged to each repository's
primary set to find playable decoys with two controls each. Whatever it yields is reported; the rule is not widened.
