# S3: drill library (Kafka)

Rule: `library/RULE.md` (frozen and committed before any decoy was read). Script: `scripts/s3_library.py`. Kafka trunk HEAD `14ad0b2339f1a8fe3a0163b7bb84993999110cfc` (2026-12-15).

## Verdict: **FAIL** — 11 decoys (target ≥ 12), 19 controls (target ≥ 24), 11 of the controls era-matched (within 183 days of their decoy).

Under the frozen rule the library is **one decoy short** and 5 controls short. Strict SZZ was not relaxed. Per PLAN-decoy §10 this is the S3 switch trigger; the decision is the owner's. A non-frozen variant (below) shows what one rule change would give, for that decision only.

## Decoy funnel

| Step | Left |
|---|---|
| selected (strict SZZ) | 120 |
| 1 primary size <=150 src lines | 41 |
| 2 approved by a non-author | 39 |
| 3 every broken line is a + line of B | 37 |
| 4 file count (all) <=5 | 17 |
| 5 hand check: bug visible in B's diff | 11 |

File-count basis: all files in B's diff (17 passed ≤ 5 on that count, ≥ 12, so the rule kept it). For reference, 32 pass on the non-test-source count.
Filter 3 dropped #14852 (1 of 2 broken lines is B context, not added) and #16321 (its broken line is not a `+` line of B). The 20 filter-4 drops and the 6 hand-check rejections are in `REJECTED.md`.

## Decoys

| PR | Key | Module | Files (all/src) | Src lines | Changed lines (all) | B date | Days B→F | Bug visible in B's diff (hand check) |
|---|---|---|---|---|---|---|---|---|
| [#17192](https://github.com/apache/kafka/pull/17192) | KAFKA-17543 | core | 4/2 | 8 | 20 | 2024-09-13 | 4 | B's new require() messages are wrong ('migration to ZK' for a migration from ZooKeeper, 'broker broker.id...'); F rewrites both messages and the check. Message defect, visible in B's diff. |
| [#16048](https://github.com/apache/kafka/pull/16048) | KAFKA-16946 | clients | 2/1 | 4 | 26 | 2024-05-31 | 14 | B's new HOST_PORT_PATTERN only accepts a scheme of letters, digits, '+', '-', '.', so listener names with '_' (SASL_PLAINTEXT://host:port) no longer parse; F widens the scheme class. The regex is in B's diff. |
| [#16217](https://github.com/apache/kafka/pull/16217) | KAFKA-16916 | clients | 2/1 | 35 | 50 | 2024-06-06 | 1 | B moves from clusterResult.nodes().get() (ExecutionException, so getCause() was right) to whenComplete() but keeps exception.getCause(), which drops the real error; F passes the exception itself. Both old and new code are in B's diff. |
| [#11151](https://github.com/apache/kafka/pull/11151) | KAFKA-14054 | streams | 2/1 | 33 | 53 | 2021-08-05 | 616 | B rethrows a TimeoutException from consumer.position() as a fatal IllegalStateException on the assumption (stated in B's own comment) that it never blocks; F found it does time out and logs it instead. |
| [#17684](https://github.com/apache/kafka/pull/17684) | KAFKA-18128 | generator | 5/2 | 80 | 97 | 2024-11-22 | 9 | B hard-codes refs/heads/trunk and walks up until the directory is literally named 'kafka', so the checker fails in PR builds/checkouts named otherwise; F looks for .git and takes the ref as an argument. |
| [#14149](https://github.com/apache/kafka/pull/14149) | KAFKA-15964 | streams | 3/2 | 58 | 118 | 2023-08-30 | 189 | B logs `stream().map(ClientState::capacity).reduce(Integer::sum)`, which is an Optional, so the log prints Optional[n]; F adds .orElse(0). Minor (log output) but in B's diff. |
| [#14115](https://github.com/apache/kafka/pull/14115) | KAFKA-15689 | metadata | 3/1 | 48 | 119 | 2023-07-28 | 93 | B's new checkDriverState() logs this.getClass().getSimpleName() as 'the event', but `this` is the driver, so every skipped-event log names KRaftMigrationDriver; F passes the event in. |
| [#10921](https://github.com/apache/kafka/pull/10921) | KAFKA-16055 | streams | 5/3 | 37 | 126 | 2021-07-21 | 931 | B turns QueryableStoreProvider.storeProviders into a HashMap that is now mutated when stream threads are added/removed while interactive queries read it; F makes it a ConcurrentHashMap. |
| [#13591](https://github.com/apache/kafka/pull/13591) | KAFKA-16217 | clients | 4/2 | 102 | 157 | 2023-06-29 | 274 | B wraps beginAbort() in try/catch inside the `while (!forceClose && hasOngoingTransaction())` shutdown loop, so a persistent error makes the loop spin forever; F sets forceClose in the catch. |
| [#9984](https://github.com/apache/kafka/pull/9984) | KAFKA-15429 | streams | 5/2 | 113 | 227 | 2021-01-29 | 946 | B adds mainConsumer.unsubscribe() to StreamThread shutdown with no try/catch, while every neighbouring close in that method is wrapped; F wraps it and logs the error. |
| [#13592](https://github.com/apache/kafka/pull/13592) | KAFKA-14862 | streams | 5/3 | 45 | 232 | 2023-04-24 | 27 | B adds TimeTrackerSupplier backed by a plain HashMap with computeIfAbsent/remove, shared across tasks on different stream threads; F swaps in ConcurrentHashMap (ConcurrentModificationException). |

**Smallest decoy (video candidate by the rule: fewest changed lines, all files):** #17192 KAFKA-17543, 20 changed lines (8 source), KAFKA-17543: Enforce that broker.id.generation.enable is not used when migrating to KRaft (#17192). Its defect is an error message. Fewest *source* lines: #16048 KAFKA-16946, 4 source lines (26 in all), a regex that stops parsing `SASL_PLAINTEXT://host:port`; it is the better on-camera bug, but the rule picks by total size, so switching is the owner's call.

## Control funnel

| Step | Count |
|---|---|
| trunk (#NNNNN) single-parent non-revert commits since 2019 | 12821 |
| not a B in selected.jsonl, not a decoy | 12701 |
| size/module/files candidates (sum over decoys) | 782 |
| referenced_later | 3 |
| blamed | 110 |
| blame_fail | 91 |
| controls drawn | 19 |
| era-matched (within 183 days) | 11 |

Blame failures are mostly lines rewritten since (the strict 'every added line still blames to C at HEAD' test), plus files moved or deleted since and commits with no non-trivial source line. Per decoy (band = candidates passing module/size/file count; era = of those within 183 days):

| Decoy | Band | Era band | Blamed | Controls |
|---|---|---|---|---|
| #9984 | 38 | 6 | 20 | 2 |
| #10921 | 64 | 5 | 12 | 2 |
| #11151 | 93 | 13 | 13 | 2 |
| #13592 | 77 | 8 | 6 | 2 |
| #13591 | 55 | 7 | 7 | 2 |
| #14115 | 15 | 3 | 15 | 1 |
| #14149 | 88 | 7 | 10 | 2 |
| #16048 | 181 | 27 | 5 | 2 |
| #16217 | 128 | 24 | 9 | 2 |
| #17192 | 41 | 9 | 11 | 2 |
| #17684 | 2 | 1 | 2 | 0 |

Short: #14115 (metadata, 1 control) and #17684 (generator: only 2 commits in the band, both fail blame, 0 controls).

## Controls

| Decoy | Control PR | Date | Module | Files (all/src) | Src lines | Era-matched | Days from decoy B | Subject |
|---|---|---|---|---|---|---|---|---|
| #9984 | [#21992](https://github.com/apache/kafka/pull/21992) | 2026-04-08 | streams | 5/2 | 125 | no | 1894 | KAFKA-20307: expose header-stores natively in IQv1 (#21992) |
| #9984 | [#18241](https://github.com/apache/kafka/pull/18241) | 2024-12-19 | streams | 5/5 | 101 | no | 1419 | KAFKA-17131: Refactor TimeDefinitions (#18241) |
| #10921 | [#10846](https://github.com/apache/kafka/pull/10846) | 2021-06-15 | streams | 4/4 | 43 | yes | -37 | KAFKA-12914: StreamSourceNode should return `null` topic name for pattern subscr |
| #10921 | [#18975](https://github.com/apache/kafka/pull/18975) | 2025-02-20 | streams | 5/3 | 43 | no | 1310 | MINOR: cleanup SinkNode generics (#18975) |
| #11151 | [#11370](https://github.com/apache/kafka/pull/11370) | 2021-10-06 | streams | 1/1 | 28 | yes | 62 | MINOR: remove unneeded size and add lock coarsening to inMemoryKeyValueStore (#1 |
| #11151 | [#10502](https://github.com/apache/kafka/pull/10502) | 2021-04-08 | streams | 2/2 | 25 | yes | -120 | KAFKA-12630: Remove deprecated KafkaClientSupplier#getAdminClient in Streams (#1 |
| #13592 | [#14216](https://github.com/apache/kafka/pull/14216) | 2023-08-18 | streams | 4/1 | 35 | yes | 115 | KAFKA-15319: Upgrade rocksdb to fix CVE-2022-37434 (#14216) |
| #13592 | [#12935](https://github.com/apache/kafka/pull/12935) | 2022-12-07 | streams | 4/2 | 38 | yes | -138 | KAFKA-14432: RocksDBStore relies on finalizers to not leak memory (#12935) |
| #13591 | [#12992](https://github.com/apache/kafka/pull/12992) | 2023-04-06 | clients | 3/1 | 118 | yes | -85 | KAFKA-14376: Add ConfigProvider to make use of environment variables KIP-887 (#1 |
| #13591 | [#24477](https://github.com/apache/kafka/pull/24477) | 2026-12-05 | clients | 4/3 | 117 | no | 1254 | KAFKA-21632: Client framework information in clients (2/N) (#24477) |
| #14115 | [#17819](https://github.com/apache/kafka/pull/17819) | 2024-11-18 | metadata | 4/3 | 55 | no | 479 | MINOR: some minor cleanups in the quorum controller. (#17819) |
| #14149 | [#16805](https://github.com/apache/kafka/pull/16805) | 2024-08-10 | streams | 3/1 | 46 | no | 344 | KAFKA-16328 Remove Deprecated config from StreamsConfig (#16805) |
| #14149 | [#20262](https://github.com/apache/kafka/pull/20262) | 2025-07-31 | streams | 3/2 | 54 | no | 700 | KAFKA-19529: State updater sensor names should be unique (#20262) |
| #16048 | [#16769](https://github.com/apache/kafka/pull/16769) | 2024-08-06 | clients | 2/1 | 5 | yes | 66 | MINOR: Rethrow caught exception instead of wrapping into LoginException (#16769) |
| #16048 | [#15383](https://github.com/apache/kafka/pull/15383) | 2024-02-19 | clients | 3/1 | 4 | yes | -102 | KAFKA-16009: Fix PlaintextConsumerTest. testMaxPollIntervalMsDelayInRevocation ( |
| #16217 | [#16833](https://github.com/apache/kafka/pull/16833) | 2024-09-03 | clients | 2/1 | 26 | yes | 88 | KAFKA-17294 Handle retriable errors when fetching offsets in new consumer (#1683 |
| #16217 | [#16832](https://github.com/apache/kafka/pull/16832) | 2024-08-14 | clients | 3/2 | 41 | yes | 67 | KAFKA-17239 add request-latency metrics for node in admin client (#16832) |
| #17192 | [#18222](https://github.com/apache/kafka/pull/18222) | 2024-12-19 | core | 4/1 | 7 | yes | 96 | KAFKA-18305: validate controller.listener.names is not in inter.broker.listener. |
| #17192 | [#13297](https://github.com/apache/kafka/pull/13297) | 2023-02-26 | core | 3/1 | 7 | no | -566 | Kafka-14743: update request metrics after callback (#13297) |

## Non-frozen variant (information for the go/no-go call, NOT the result)

Same rule with one change: file count on non-test source files instead of all files (the rule's own fallback, which it only allows when fewer than 12 pass filter 4). The 15 extra candidates were hand-checked by the same reader after the frozen result was known, so this is not blind. Output in `library/alt/`.

- Decoys: **17** (the 11 above + #13408, #13078, #14180, #12932, #14992, #12850; 9 of the 15 extras rejected, reasons in `library/alt/hand_check.json`).
- Controls: **27**, 14 era-matched. Decoys short of two controls: #12932 (0), #13078 (1), #13408 (1), #14115 (1), #17684 (0).
- Verdict under the variant: PASS on counts (17 ≥ 12, 27 ≥ 24), but 2 decoys (generator module) have no control, so a full 1-decoy + 2-control batch exists for 12 decoys.
- Adopting it is a rule change after seeing data; if used, log it under Deviations in RULE.md and say so in the write-up.

## Files

`library/RULE.md`, `library/decoys.json`, `library/controls.json`, `library/REJECTED.md`, `library/hand_check.json`, `library/decoy_candidates.json`, `library/funnel_decoys.json`, `library/funnel_controls.json`, `library/controls_progress.jsonl` (every blame tried), `library/alt/` (variant).
