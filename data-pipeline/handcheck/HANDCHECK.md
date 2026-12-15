# S4: PREREG hand-check of the Kafka review figure

Rule: `research/decoy/PREREG.md`. Automatic scoring: `research/decoy/data/scored.jsonl`. Helper that re-anchors every comment onto B's final file: `data-pipeline/scripts/s4_anchor.py` (output `handcheck/anchors.md`, `anchors.jsonl`). Tally: `data-pipeline/scripts/s4_tally.py` (this file, `handcheck_calls.json`).

**Hand-check standard (anchoring only, as PREREG says):** take the line the review comment was attached to, follow that code through later PR revisions and edits (by text, not by the revision's line number), and find it in the file as B committed it. Hit if it, or the comment's multi-line span, is within ±3 lines of a broken line. Any non-author comment counts, nits included; the rule is not reinterpreted. The hand call overrides the automatic call.

## Result

| Set | Automatic (RESULT.md) | After PREREG hand-check (all hits + 10 seeded misses) | After checking every row (extra, not PREREG) |
|---|---|---|---|
| **Primary (≤150 lines, approved)** | **23 of 39** (59.0%, Wilson 95% 43.4-72.9) | **23 of 39** (59.0%, Wilson 95% 43.4-72.9) | **21 of 39** (53.8%, Wilson 95% 38.6-68.4) |
| All sizes, approved | **67 of 109** (61.5%, Wilson 95% 52.1-70.1) | **69 of 109** (63.3%, Wilson 95% 53.9-71.8) | **65 of 109** (59.6%, Wilson 95% 50.2-68.4) |

Headline after the pre-registered hand-check: "Apache Kafka reviewers approved 23 of 39 changes that later needed a bug fix without a comment on the lines that broke." M = 39 ≥ 20, so it may lead.

Overrides (PREREG items): **5** — #14685 hit→miss (not approved, outside every denominator); #14852 hit→miss; #13267 hit→miss; #14127 hit→miss; #14746 miss→hit.

**The seeded sample found a miss that was really a hit (#14746: comment on an older, force-pushed revision, 20 lines away by number, on the same statement by code).** That failure mode can hit any miss, so every other row was re-anchored too (last column). It turned up 2 more primary hits (#12828, #9984) and 2 outside the primary set (#15048, #11284). The primary set is now fully checked: every non-author thread in the broken files of all 39 approved primary PRs was placed in B (none left unplaced). Outside the primary set, threads in 11 approved misses could not be placed automatically (code rewritten before merge) and were not hand-placed: #11780, #13465, #9401, #12561, #13561, #12965, #14881, #14557, #14937, #13562, #14083. The all-sizes column on the right is therefore an upper bound on misses.

**Recommendation:** the pre-registered figure is 23 of 39. The fully checked figure is 21 of 39, and a reader re-checking every PR would get that one. Lead with **21 of 39** and log the extra check as a deviation in RESULT.md (it only lowers the number). Either way M ≥ 20 and S4 passes.

## Were the hits about the bug? (NOT pre-registered; colour only)

One reader's opinion of whether the hit comment pointed at the defect the later fix F changed. Primary hand hits (16): Yes 2, Partly 2, No 12. All approved hand hits (40): Yes 5, Partly 9, No 26. Extra-check hits: #12828 Yes, #9984 Yes, #15048 No, #11284 No. 'Partly' = the comment raised a neighbouring concern in the same code but not the failure F fixed. This does not change any count.

## Items

| PR | Key | Set | Approved | Item | Auto | Hand | Reason | About the bug? (not prereg) |
|---|---|---|---|---|---|---|---|---|
| [#6073](https://github.com/apache/kafka/pull/6073) | KAFKA-16965 | primary | yes | hit | hit | hit | comments on the TimeoutException message lines (986, 990), inside broken 985-996 | No |
| [#7887](https://github.com/apache/kafka/pull/7887) | KAFKA-18021 | primary | yes | hit | hit | hit | comment on broken condition line 105 (negative interval as the disable switch) | No |
| [#9726](https://github.com/apache/kafka/pull/9726) | KAFKA-15377 | primary | yes | hit | hit | hit | comment on the `if` guard at 439, directly above broken 440 | No |
| [#11220](https://github.com/apache/kafka/pull/11220) | KAFKA-15102 | primary | yes | hit | hit | hit | naming nits on the method lines 78 and 83, 1 above broken 79 and 84 | No |
| [#11920](https://github.com/apache/kafka/pull/11920) | KAFKA-14774 | primary | yes | hit | hit | hit | dajac's two comments sit on lines 207 and 209 (comment line and sibling field), 1 from broken 208 | No |
| [#12850](https://github.com/apache/kafka/pull/12850) | KAFKA-15755 | primary | yes | hit | hit | hit | thread on `this.data = new LeaveGroupResponseData()` in the v0-v2 branch, rewritten into broken 70-72 | No |
| [#13408](https://github.com/apache/kafka/pull/13408) | KAFKA-15353 | primary | yes | hit | hit | hit | nit on the newIsr list line, which became broken line 88 (LinkedList -> ArrayList) | No |
| [#13489](https://github.com/apache/kafka/pull/13489) | KAFKA-15218 | primary | yes | hit | hit | hit | 'bypass => bypasses' on the code comment at 990, 2 above broken 992 | No |
| [#13828](https://github.com/apache/kafka/pull/13828) | KAFKA-15135 | primary | yes | hit | hit | hit | comments sit on broken lines 240/241 themselves ('use the constant') | No |
| [#14009](https://github.com/apache/kafka/pull/14009) | KAFKA-15532 | primary | yes | hit | hit | hit | comments on the lag return; the review produced broken line 122 itself | Partly |
| [#14115](https://github.com/apache/kafka/pull/14115) | KAFKA-15689 | primary | yes | hit | hit | hit | 'should this be info?' on the log call at 304, 1 above broken 305 | No |
| [#14852](https://github.com/apache/kafka/pull/14852) | KAFKA-16086 | primary | yes | hit | hit | miss **OVERRIDE** | the filter/collect lines commented on sit 6-10 lines below broken 304-305 in B (4-5 lines in the commented revision); auto compared revision line 308 with B's numbering |  |
| [#14992](https://github.com/apache/kafka/pull/14992) | KAFKA-17111 | primary | yes | hit | hit | hit | javadoc request on broken constructor line 248 | No |
| [#16048](https://github.com/apache/kafka/pull/16048) | KAFKA-16946 | primary | yes | hit | hit | hit | nit on the code comment at 95, 2 above the broken regex at 97 | No |
| [#17192](https://github.com/apache/kafka/pull/17192) | KAFKA-17543 | primary | yes | hit | hit | hit | 'is this description "migration to zk" correct?' on broken message line 970 | Yes |
| [#17684](https://github.com/apache/kafka/pull/17684) | KAFKA-18128 | primary | yes | hit | hit | hit | 'this condition depends on the project folder name' on broken line 96 | Yes |
| [#6363](https://github.com/apache/kafka/pull/6363) | KAFKA-15888 | all-sizes | yes | hit | hit | hit | client-id sequence question on broken line 194 | Yes |
| [#7577](https://github.com/apache/kafka/pull/7577) | KAFKA-15607 | all-sizes | yes | hit | hit | hit | 'larger or equal?' on broken log line 280 | No |
| [#8900](https://github.com/apache/kafka/pull/8900) | KAFKA-16017 | all-sizes | yes | hit | hit | hit | 'period at the end' on the code comment at 259, 2 above broken 261 | No |
| [#11323](https://github.com/apache/kafka/pull/11323) | KAFKA-14809 | all-sizes | yes | hit | hit | hit | log-message comment spans 491-499, covering broken 493-496 | Partly |
| [#11572](https://github.com/apache/kafka/pull/11572) | KAFKA-14645 | all-sizes | yes | hit | hit | hit | suggestion on broken line 787 and comments at 758-759, within 2 of broken 760 | No |
| [#11777](https://github.com/apache/kafka/pull/11777) | KAFKA-16047 | all-sizes | yes | hit | hit | hit | 'nit: indent' on broken line 43 | No |
| [#11781](https://github.com/apache/kafka/pull/11781) | KAFKA-15018 | all-sizes | yes | hit | hit | hit | log-level question at 283, 3 from broken 280 | No |
| [#12207](https://github.com/apache/kafka/pull/12207) | KAFKA-15537 | all-sizes | yes | hit | hit | hit | 'update the message just below' at 235, 3 above broken 238 | Partly |
| [#12862](https://github.com/apache/kafka/pull/12862) | KAFKA-18189 | all-sizes | yes | hit | hit | hit | comments on broken log lines 127-130 | Yes |
| [#12870](https://github.com/apache/kafka/pull/12870) | KAFKA-14744 | all-sizes | yes | hit | hit | hit | comments on broken line 237 and the line 2 above broken 235 | No |
| [#13204](https://github.com/apache/kafka/pull/13204) | KAFKA-16015 | all-sizes | yes | hit | hit | hit | try-with-resources comment on the Admin.create line (105), 2 from broken 103 | No |
| [#13267](https://github.com/apache/kafka/pull/13267) | KAFKA-15915 | all-sizes | yes | hit | hit | miss **OVERRIDE** | the commented `requestInFlight` line is 221 in B, 6 below broken 215; the sleep line is gone |  |
| [#13275](https://github.com/apache/kafka/pull/13275) | KAFKA-15511 | all-sizes | yes | hit | hit | hit | log nit on 297, 1 below broken 296 | No |
| [#13374](https://github.com/apache/kafka/pull/13374) | KAFKA-15114 | all-sizes | yes | hit | hit | hit | help-text comment placed at 121, 1 above broken 122 | Partly |
| [#13429](https://github.com/apache/kafka/pull/13429) | KAFKA-15202 | all-sizes | yes | hit | hit | hit | suggestions on broken line 242 and its neighbours | No |
| [#13434](https://github.com/apache/kafka/pull/13434) | KAFKA-15800 | all-sizes | yes | hit | hit | hit | 'should this be deserializedKey?' on broken line 92 | No |
| [#13535](https://github.com/apache/kafka/pull/13535) | KAFKA-17168 | all-sizes | yes | hit | hit | hit | constructor-prefix question on broken line 40 | Yes |
| [#13760](https://github.com/apache/kafka/pull/13760) | KAFKA-16319 | all-sizes | yes | hit | hit | hit | mimaison's suggestion spans revision lines 79-84, which became B 84-87, right after broken 83 | No |
| [#14118](https://github.com/apache/kafka/pull/14118) | KAFKA-16577 | all-sizes | yes | hit | hit | hit | WakedupFuture question at 42 (renamed WakeupFuture), 3 above broken 45 | Partly |
| [#14127](https://github.com/apache/kafka/pull/14127) | KAFKA-16105 | all-sizes | yes | hit | hit | miss **OVERRIDE** | jeqo's suggestion spans the forEach block at B 250-262, 7 below broken 240-243 |  |
| [#14406](https://github.com/apache/kafka/pull/14406) | KAFKA-16608 | all-sizes | yes | hit | hit | hit | await comments placed at 941, 2 above broken 943 | No |
| [#14648](https://github.com/apache/kafka/pull/14648) | KAFKA-16046 | all-sizes | yes | hit | hit | hit | comments on broken store-supplier line 113 | Partly |
| [#14685](https://github.com/apache/kafka/pull/14685) | KAFKA-16012 | all-sizes | no | hit | hit | miss **OVERRIDE** | the trace-log line commented on is line 426 in B, 4 above broken 430 (PR not approved) |  |
| [#14690](https://github.com/apache/kafka/pull/14690) | KAFKA-16639 | all-sizes | no | hit | hit | hit | comment on broken line 172 (PR not approved) | No |
| [#14774](https://github.com/apache/kafka/pull/14774) | KAFKA-16371 | all-sizes | yes | hit | hit | hit | guard-error question at 499, 3 from broken 496 | Partly |
| [#14835](https://github.com/apache/kafka/pull/14835) | KAFKA-16152 | all-sizes | yes | hit | hit | hit | comment-wording nit at 433, 2 above broken 435 | No |
| [#16041](https://github.com/apache/kafka/pull/16041) | KAFKA-17954 | all-sizes | no | hit | hit | hit | mjsax's comment is on the gauge lambda that became broken line 177 (tool failed to place it; placed by hand; PR not approved) | Partly |
| [#16215](https://github.com/apache/kafka/pull/16215) | KAFKA-18200 | all-sizes | yes | hit | hit | hit | thread on broken line 899 | Partly |
| [#17636](https://github.com/apache/kafka/pull/17636) | KAFKA-18027 | all-sizes | yes | hit | hit | hit | 'split into two lines?' at 152, 2 from broken 150 | No |
| [#10921](https://github.com/apache/kafka/pull/10921) | KAFKA-16055 | primary | yes | seeded miss | miss | miss | 1 non-author thread(s) in the broken file(s); nearest re-anchored is 23 lines away |  |
| [#12366](https://github.com/apache/kafka/pull/12366) | KAFKA-14980 | primary | yes | seeded miss | miss | miss | no non-author inline comment in the broken file(s) |  |
| [#13078](https://github.com/apache/kafka/pull/13078) | KAFKA-16229 | primary | yes | seeded miss | miss | miss | no non-author inline comment in the broken file(s) |  |
| [#13592](https://github.com/apache/kafka/pull/13592) | KAFKA-14862 | primary | yes | seeded miss | miss | miss | no non-author inline comment in the broken file(s) |  |
| [#13927](https://github.com/apache/kafka/pull/13927) | KAFKA-16097 | primary | yes | seeded miss | miss | miss | no non-author inline comment in the broken file(s) |  |
| [#14746](https://github.com/apache/kafka/pull/14746) | KAFKA-16009 | primary | yes | seeded miss | miss | hit **OVERRIDE** | lucasbru's thread sits on `wakeupTrigger.clearActiveTask()` in poll()'s finally block (revision line 442, before a force-push), which is broken line 462 `wakeupTrigger.clearTask()` in B | Partly |
| [#15328](https://github.com/apache/kafka/pull/15328) | KAFKA-16461 | primary | yes | seeded miss | miss | miss | no non-author inline comment in the broken file(s) |  |
| [#15443](https://github.com/apache/kafka/pull/15443) | KAFKA-17214 | primary | yes | seeded miss | miss | miss | no non-author inline comment in the broken file(s) |  |
| [#16217](https://github.com/apache/kafka/pull/16217) | KAFKA-16916 | primary | yes | seeded miss | miss | miss | no non-author inline comment in the broken file(s) |  |
| [#17344](https://github.com/apache/kafka/pull/17344) | KAFKA-18067 | primary | yes | seeded miss | miss | miss | no non-author inline comment in the broken file(s) |  |
| [#9984](https://github.com/apache/kafka/pull/9984) | KAFKA-15429 | primary | yes | extra | miss | hit **OVERRIDE** | cadonna's 'It is illegal to unsubscribe a closed consumer' on `mainConsumer.unsubscribe()`, which the review moved to broken line 1080 | Yes |
| [#12828](https://github.com/apache/kafka/pull/12828) | KAFKA-14816 | primary | yes | extra | miss | hit **OVERRIDE** | C0urante/imcdo thread on `new HttpClient(SSLUtils.createClientSideSslContextFactory(config))` (revision line 52) which became broken line 61 | Yes |
| [#11284](https://github.com/apache/kafka/pull/11284) | KAFKA-16345 | all-sizes | yes | extra | miss | hit **OVERRIDE** | comment on the validateInteger line at 78, 1 above broken 79 | No |
| [#15048](https://github.com/apache/kafka/pull/15048) | KAFKA-16473 | all-sizes | yes | extra | miss | hit **OVERRIDE** | comment on `formatStorageCmd(...)` (param renamed), which is broken line 90 | No |

Rows of type *extra* are outside the PREREG sample (found by re-anchoring every row); they feed only the last column of the result table.
