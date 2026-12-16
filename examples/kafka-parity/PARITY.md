# Parity: `pnpm decoy-library` on Apache Kafka

`python3 data-pipeline/scripts/kafka_parity.py <out>` runs the command with `--profile kafka` on the bare clone in
`data-pipeline/raw/kafka.git` (trunk; the frozen run's inputs: the Jira Bug/Fixed key exports, the approvals in
`scored.jsonl`, `hand_check.json`) and compares its output with the files Kafka's own scripts wrote. Output of the run
on 2026-12-16:

```
11 decoys, 19 controls, 9 drills -> <out>
identical  selected.jsonl  (vs research/decoy/data/selected.jsonl)
identical  excluded.tsv  (vs research/decoy/data/excluded.tsv)
identical  select_stats.json  (vs research/decoy/data/select_stats.json)
identical  decoy_candidates.json  (vs decoy/data-pipeline/library/decoy_candidates.json)
identical  decoys.json  (vs decoy/data-pipeline/library/decoys.json)
identical  controls.json  (vs decoy/data-pipeline/library/controls.json)
identical  controls_progress.jsonl  (vs decoy/data-pipeline/library/controls_progress.jsonl)
identical  drill_set item ids (30)
identical  drill_set batches (9)
item fields that differ (items): {"bug_note": 11, "description": 6, "kafka_review": 11}
exit 0
```

Every rule output is byte-identical: the strict SZZ selection, its exclusions and counts, the decoy candidates, the 11
decoys, the 19 controls and the order the draw tried them in. The drill set has the same 30 items in the same 9 drills.
Three item fields differ, all of them Kafka-only data a repository cannot supply:

- `kafka_review` (11 decoys): how Kafka's reviewers treated each change, from the GitHub review measurement. Team
  libraries leave it out and the apps drop the row that shows it.
- `bug_note` (11 decoys): Kafka's notes were written by hand for the reveal. The command uses the hand-check note when
  `--hand-check` gives one, else the fix commit's subject.
- `description` (6 items): those Kafka commits have no message body, so Kafka's builder used the GitHub pull request
  body. The command uses the commit message.

The Kafka scripts themselves now call the same rule code (`data-pipeline/scripts/decoy_rule.py`, `control_draw.py`,
`drill_writer.py`); re-running them reproduces `data-pipeline/library/*` and `packages/core/library/*` byte for byte.
