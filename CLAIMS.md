# Claims

Every figure used in the drill room, the Jira page, the README, the write-up and the video, with the file that backs it.

| Claim | Value | Source |
|---|---|---|
| Kafka reviewers approved N of M changes that later needed a bug fix without a comment on the lines that broke (headline, every row re-anchored by hand) | 21 of 39 (53.8%, Wilson 95% 38.6–68.4) | `data-pipeline/handcheck/HANDCHECK.md`; reproduced by `pnpm measure` |
| Same, pre-registered rule and pre-registered hand-check | 23 of 39 (59.0%, 43.4–72.9) | `data-pipeline/kafka_reviews/RESULT.md`, `HANDCHECK.md`; `pnpm measure` |
| All sizes, pre-registered | 67 of 109 | `data-pipeline/kafka_reviews/RESULT.md` |
| Bug-introducing Kafka PRs found by strict SZZ (2023–2024 fixes) | 120; 41 at ≤ 150 source lines | `data-pipeline/kafka_reviews/RESULT.md`, `selected.jsonl` |
| Engine parity with the measurement | 120 of 120 rows | `pnpm measure`; `packages/core/test/kafka_parity.test.ts` |
| Drill library under the frozen rule | 11 decoys, 19 controls, 9 full batches | `data-pipeline/library/LIBRARY.md`, `RULE.md`; `packages/core/test/library.test.ts` |
| Every drill change is under 150 lines of non-test source | all 30 items | `packages/core/test/guards.test.ts` |
| First drill: KAFKA-17543, found 4 days later | 4 days | `packages/core/library/drill_set.json` (d17192) |
| KAFKA-15429 found 946 days later | 946 days | `drill_set.json` (d9984) |
| Claude Code, every drill three times | caught 22 of 27 decoys (Wilson 95% 63.3–91.8), flagged 2 of 54 clean changes (1.0–12.5), same result in all 3 runs on 7 of 9 drills | `evidence/agent-bench/summary.json`; `pnpm --filter @decoy/core run agent-bench -- --cached` |
| Hit window | ±3 lines, same as the measurement | `packages/core/src/score.ts` (`WINDOW`), `PREREG.md` |
| Team counts shown only from 3 reviewers | 3 | `packages/core/src/guards.ts` (`MIN_TEAM`) |
| Rates instead of counts only from 10 decoys | 10 | `packages/core/src/rates.ts` (`RATE_AFTER`) |
| Unasked drills: at most one batch per reviewer per fortnight | 14 days | `packages/core/src/guards.ts` (`FORTNIGHT_MS`) |
| Loading a drill on a fresh workspace | 4 steps, about 30 s (measured 28 s on decoy-drills, 2026-12-17) | `STATUS.md` |
| Unit and service tests | 1,107 (core 1,072, Bitbucket app 30, Jira app 5) | `pnpm test` |
| Browser tests | 43 (38 Bitbucket screens, 5 Jira page), axe with no serious or critical findings | `packages/*/e2e` |
| Engine coverage | 100% statements, branches, functions, lines | `packages/core/jest.config.js` gate |
