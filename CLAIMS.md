# Claims

Every figure used in the drill room, the Jira page, the README, the write-up and the video, with the file that backs it.

| Claim | Value | Source |
|---|---|---|
| Kafka reviewers approved N of M changes that later needed a bug fix without a comment on the lines that broke (headline, every row re-anchored by hand) | 21 of 39 (53.8%, Wilson 95% 38.6–68.4) | `data-pipeline/handcheck/HANDCHECK.md`; reproduced by `pnpm measure` |
| Same, pre-registered rule and pre-registered hand-check | 23 of 39 (59.0%, 43.4–72.9) | `data-pipeline/kafka_reviews/RESULT.md`, `HANDCHECK.md`; `pnpm measure` |
| All sizes, pre-registered | 67 of 109 | `data-pipeline/kafka_reviews/RESULT.md` |
| Apache Flink, same pre-registered rule, automatic | 14 of 20 approved without a comment near the lines that broke (70.0%, Wilson 95% 48.1–85.5); all sizes 57 of 78 | `data-pipeline/other_repos/PREREG.md`, `RESULT.md`, `RESULT.json`; `pnpm --filter @decoy/core run measure-other` |
| Apache Spark, same pre-registered rule, automatic | 83 of 130 (63.8%, 55.3–71.6); all sizes 172 of 252 | same |
| Bug-introducing Kafka PRs found by strict SZZ (2023–2024 fixes) | 120; 41 at ≤ 150 source lines | `data-pipeline/kafka_reviews/RESULT.md`, `selected.jsonl` |
| Of the 18 approved changes where a reviewer did comment near the lines that broke, comments that were about the defect | 4 of 18 (one reader's post-hoc call, not pre-registered) | `data-pipeline/handcheck/HANDCHECK.md` ("Were the hits about the bug?" plus the two extra-check hits #12828, #9984) |
| Engine parity with the measurement | 120 of 120 rows | `pnpm measure`; `packages/core/test/kafka_parity.test.ts` |
| Drill library under the frozen rule | 11 decoys, 19 controls, 9 full batches | `data-pipeline/library/LIBRARY.md`, `RULE.md`; `packages/core/test/library.test.ts` |
| Every drill change is under 150 lines of non-test source | all 30 items | `packages/core/test/guards.test.ts` |
| First drill: KAFKA-17543, found 4 days later | 4 days | `packages/core/library/drill_set.json` (d17192) |
| KAFKA-15429 found 946 days later | 946 days | `drill_set.json` (d9984) |
| Claude Code over MCP, live against the production Jira app: list-drills → sit-drill → submit-review ×3 → reveal on drill 1 | caught the decoy (requested changes, with comments on KafkaConfig.scala:850 and :970, the lines the fix changed), 0 false alarms. The sitting in the demo video: requested changes on the decoy (tray A), comments on 850, 969 and 970, 0 false alarms, caught (`evidence/mcp/sitting-drill1-video.txt`, the formatted view shown on screen). An earlier sitting commented on the same lines but approved: commented then approved, 1 false alarm | `evidence/mcp/TRANSCRIPT.md`, `evidence/mcp/sitting-drill1-video.txt`, `evidence/mcp/sitting-drill1.tools.jsonl`, `evidence/mcp/consent-screen.png` |
| Claude Code, every drill three times, run locally with `claude -p` on the exact tray text the MCP `sit-drill` tool returns, scored by the same engine (local benchmark; the over-MCP proof is the row above) | caught 21 of 27 decoys (Wilson 95% 59.2–89.4), flagged 2 of 54 clean changes (1.0–12.5), same result in all 3 runs on 6 of 9 drills. A catch needs a comment within three lines of a line the fix changed and a request for changes; commenting on the bug and approving is not counted. Kafka's history is public; the agent saw only the tray text, with no keys, PR numbers or dates | `evidence/agent-bench/summary.json`; `pnpm --filter @decoy/core run agent-bench -- --cached` |
| Kafka's reviewers on the 11 decoys | approved all 11; a comment within three lines of the bug on 5; a comment about the bug on 3 (one reader's call) | `packages/core/library/drill_set.json` (`kafka_review`), `packages/core/test/library.test.ts` |
| Claude Code, no hint (not told one of three had a bug), 9 drills, one run | caught 6 of 9; requested changes on the buggy pull request in 7 of 9; 4 of 18 clean pull requests flagged | `evidence/agent-bench/controls/summary.json`; `pnpm --filter @decoy/core run agent-controls -- --cached` |
| Claude Code, no hint, six sets of three clean changes | flagged 7 of 18 clean pull requests; at least one flag in all 6 sets | same |
| Hit window | ±3 lines, same as the measurement | `packages/core/src/score.ts` (`WINDOW`), `PREREG.md` |
| Team totals appear only from 3 finishers (a team feature; not shown in the judge path) | 3 | `packages/core/src/guards.ts` (`MIN_TEAM`) |
| Rates instead of counts only from 10 decoys | 10 | `packages/core/src/rates.ts` (`RATE_AFTER`) |
| Unasked drills: at most one batch per reviewer per fortnight | 14 days | `packages/core/src/guards.ts` (`FORTNIGHT_MS`) |
| Setting up a drill | about a minute (about 60 s in the production browser pass; 28 s in an earlier development run) | production browser pass (screen recording in the demo video) |
| Unit and service tests | 1,156 (core 1,105, Bitbucket app 41, Jira app 10), plus 10 library-builder tests | `pnpm test`; `python3 data-pipeline/scripts/test_repo_library.py` |
| Drills from any repository: `pnpm decoy-library` on Kafka picks the same 11 decoys and 19 controls as the shipped library; on Apache Commons Lang it builds 27 drills from 284 fix commits | 11/19 identical; 27 drills | `examples/kafka-parity/PARITY.md`, `examples/commons-lang/LIBRARY-REPORT.md` |
| Browser tests | 71 (61 Bitbucket screens, including 7 on a team library, 10 Jira page) at 375, 768, 1280, 1440 px, light and dark; axe with no serious or critical findings | `packages/*/e2e` |
| Engine coverage | 100% statements, branches, functions, lines | `packages/core/jest.config.js` gate |
