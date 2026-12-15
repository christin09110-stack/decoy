# Rejected decoy candidates

From `research/decoy/data/selected.jsonl` (120 strict-SZZ rows), by the filter in `RULE.md` that removed them.

## Filter 1: more than 150 non-test source lines (79)

#6045 (578), #6363 (2372), #6705 (812), #7577 (182), #7749 (397), #7844 (730), #8257 (405), #8900 (265), #9032 (2023), #9401 (897), #9418 (1960), #9769 (590), #9883 (545), #9901 (1788), #10931 (3658), #10942 (792), #11284 (3881), #11323 (487), #11572 (443), #11777 (431), #11780 (2677), #11781 (983), #11969 (804), #12207 (241), #12554 (237), #12561 (547), #12600 (285), #12715 (629), #12862 (993), #12870 (371), #12951 (475), #12965 (335), #12983 (2157), #12990 (299), #12998 (1190), #13010 (954), #13040 (1526), #13204 (665), #13267 (238), #13275 (1131), #13374 (225), #13429 (249), #13434 (685), #13461 (2180), #13465 (848), #13487 (1109), #13535 (923), #13561 (648), #13562 (731), #13735 (274), #13760 (309), #13821 (839), #14083 (2318), #14118 (159), #14127 (633), #14208 (961), #14406 (3479), #14529 (2617), #14557 (1164), #14558 (165), #14628 (1772), #14648 (1600), #14685 (312), #14690 (1454), #14774 (719), #14835 (319), #14881 (161), #14909 (1427), #14912 (301), #14937 (427), #15048 (243), #15834 (253), #15986 (986), #16023 (223), #16041 (217), #16215 (705), #16837 (251), #17502 (1347), #17636 (1587)

## Filter 2: not approved by a non-author (2)

#11449, #6771

## Filter 3: a broken line is not a `+` line of B (2)

- #14852 KAFKA-16086: 1 of 2 broken lines are not added by B: [['streams/src/main/java/org/apache/kafka/streams/state/internals/RocksDBStore.java', 304]]
- #16321 KAFKA-16895: 1 of 1 broken lines are not added by B: [['core/src/main/java/kafka/log/remote/RemoteLogManager.java', 908]]

## Filter 4: more than 5 files in B's diff, all files counted (20)

| PR | Files (all) | Files (non-test source) |
|---|---|---|
| #7887 | 8 | 3 |
| #9726 | 6 | 5 |
| #11220 | 7 | 7 |
| #12366 | 13 | 6 |
| #12828 | 14 | 7 |
| #12850 | 7 | 5 |
| #12932 | 7 | 4 |
| #13078 | 7 | 4 |
| #13408 | 14 | 5 |
| #13489 | 19 | 7 |
| #13828 | 8 | 4 |
| #13927 | 18 | 6 |
| #14009 | 7 | 4 |
| #14180 | 6 | 3 |
| #14746 | 8 | 3 |
| #14992 | 6 | 3 |
| #15007 | 8 | 3 |
| #15387 | 19 | 5 |
| #15443 | 13 | 3 |
| #17344 | 7 | 4 |

## Filter 5: hand check, bug not visible in B's diff (6)

- #11940 KAFKA-6793: F only changes log.warn to log.info for unused configs; the warn level was already there before B (B only merged per-key warnings into one line). The defect is not introduced by B's diff.
- #11920 KAFKA-14774: F's real fix is config.removeReconfigurable(acceptor) in SocketServer, outside B's diff; F touches B's line only to widen its visibility for a test.
- #10610 KAFKA-14863: B only replaces deprecated newInstance() with getDeclaredConstructor().newInstance(); the connector-only instantiation that F removes predates B.
- #13226 KAFKA-15552: B only changes the record version on the ProducerIdsRecord line (HIGHEST_SUPPORTED_VERSION -> 0); the wrong field firstProducerId() that F fixes predates B.
- #15328 KAFKA-16461: The NPE needs ConsumerConfig.DEFAULT_GROUP_REMOTE_ASSIGNOR to be null, which is defined outside B's diff; B's diff shows only an optional argument with that constant as default.
- #6073 KAFKA-16965: F adds the metadata error as the TimeoutException cause; those exceptions had no cause before B either. B only reworded the messages.
