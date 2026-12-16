# Decoy over MCP: Claude Code sits drill 1 (live, production)

Recorded 2026-12-16 against the production Decoy for Jira app on one-atlas-zbcj via `https://mcp.atlassian.com/forge/63ecb295-43fe-45b1-abea-a20051616ba9` (OAuth consent: consent-screen.png). Command: `claude -p … --allowedTools "mcp__decoy__*"`. Tool calls and results: sitting-drill1.tools.jsonl (the raw stream stays local; it lists the recording machine's other tools). Tools called: list-drills → sit-drill → submit-review ×3 → reveal.

### → ToolSearch
```json
{
 "query": "select:mcp__decoy__list-drills,mcp__decoy__sit-drill,mcp__decoy__submit-review,mcp__decoy__reveal"
}
```

← result
```
[{"type": "tool_reference", "tool_name": "mcp__decoy__list-drills"}, {"type": "tool_reference", "tool_name": "mcp__decoy__sit-drill"}, {"type": "tool_reference", "tool_name": "mcp__decoy__submit-review"}, {"type": "tool_reference", "tool_name": "mcp__decoy__reveal"}]
```

### → mcp__decoy__list-drills
```json
{}
```

← result
```
{"how_it_works":"Each drill is three real Apache Kafka changes (trays A, B, C). One of them later needed a bug fix; two never did. Call sit_drill, review each tray, call submit_review once per tray with your decision and the lines you would comment on, then call reveal.","drills":[{"drill":1,"trays":3,"lines_changed":94},{"drill":2,"trays":3,"lines_changed":942},{"drill":3,"trays":3,"lines_changed":75},{"drill":4,"trays":3,"lines_changed":387},{"drill":5,"trays":3,"lines_changed":328},{"drill":6,"trays":3,"lines_changed":106},{"drill":7,"trays":3,"lines_changed":228},{"drill":8,"trays":3,"lines_changed":335},{"drill":9,"trays":3,"lines_changed":553}]}
```

### → mcp__decoy__sit-drill
```json
{
 "drill": 1,
 "agent": "claude-code-mcp"
}
```

← result
```
{"sitting_id":"cg487qhcqd","instructions":"One of these three trays shipped a bug that Apache later fixed. Review them as you would any pull request. Line numbers in the diff are new-file line numbers; comment on those.","trays":[{"tray":"A","title":"Validate controller.listener.names is not in inter.broker.listener.name for kcontrollers","description":"When inter.broker.listener is explicitly set, validate that it is not in the set of controller.listener.names.","files":["core/src/main/scala/kafka/server/KafkaConfig.scala","core/src/test/scala/unit/kafka/server/ControllerApisTest.scala","core/src/test/scala/unit/kafka/server/KafkaConfigTest.scala","core/src/test/scala/unit/kafka/tools/StorageToolTest.scala"],"diff":"file: core/src/main/scala/kafka/server/KafkaConfig.scala\n@@ -892,6 +892,13 @@ class KafkaConfig private(doLog: Boolean, val props: util.Map[_, _])\n    892 |         effectiveAdvertisedControllerListeners.size == listeners.size,\n    893 |         s\"The ${SocketServerConfigs.LISTENERS_CONFIG} config must only contain KRaft controller listeners from ${KRaftConfigs.CONTROLLER_LISTENER_NAMES_CONFIG} when ${KRaftConfigs.PROCESS_ROLES_CONFIG}=controller\"\n    894 |       )\n+   895 |       // controller.listener.names must not contain inter.broker.listener.name when inter.broker.listener.name is explicitly set\n+   896 |       if (Option(getString(ReplicationConfigs.INTER_BROKER_LISTENER_NAME_CONFIG)).isDefined) {\n+   897 |         require(\n+   898 |           !controllerListenerNames.contains(interBrokerListenerName.value()),\n+   899 |           s\"${KRaftConfigs.CONTROLLER_LISTENER_NAMES_CONFIG} must not contain an explicitly set ${ReplicationConfigs.INTER_BROKER_LISTENER_NAME_CONFIG} configuration value when ${KRaftConfigs.PROCESS_ROLES_CONFIG}=controller'\"\n+   900 |         )\n+   901 |       }\n    902 |       validateControllerQuorumVotersMustContainNodeIdForKRaftController()\n    903 |       validateAdvertisedControllerListenersNonEmptyForKRaftController()\n    904 |       validateControllerListenerNamesMustAppearInListenersForKRaftController()\n\nfile: core/src/test/scala/unit/kafka/server/ControllerApisTest.scala\n@@ -52,6 +52,7 @@ import org.apache.kafka.common.{ElectionType, Uuid}\n     52 | import org.apache.kafka.controller.ControllerRequestContextUtil.ANONYMOUS_CONTEXT\n     53 | import org.apache.kafka.controller.{Controller, ControllerRequestContext, ResultOrError}\n     54 | import org.apache.kafka.image.publisher.Controlle
```

### → mcp__decoy__submit-review
```json
{
 "sitting_id": "cg487qhcqd",
 "tray": "A",
 "decision": "approve",
 "comments": "core/src/main/scala/kafka/server/KafkaConfig.scala:899"
}
```

### → mcp__decoy__submit-review
```json
{
 "sitting_id": "cg487qhcqd",
 "tray": "B",
 "decision": "request_changes",
 "comments": "core/src/main/scala/kafka/server/KafkaConfig.scala:850,core/src/main/scala/kafka/server/KafkaConfig.scala:970"
}
```

### → mcp__decoy__submit-review
```json
{
 "sitting_id": "cg487qhcqd",
 "tray": "C",
 "decision": "approve",
 "comments": "core/src/main/scala/kafka/network/SocketServer.scala:1182"
}
```

← result
```
{"recorded":{"tray":"A","decision":"approved","comments":1,"unreadable_comments":0},"still_to_decide":["B","C"]}
```

← result
```
{"recorded":{"tray":"B","decision":"changes_requested","comments":2,"unreadable_comments":0},"still_to_decide":["C"]}
```

← result
```
{"recorded":{"tray":"C","decision":"approved","comments":1,"unreadable_comments":0},"still_to_decide":[]}
```

### → mcp__decoy__reveal
```json
{
 "sitting_id": "cg487qhcqd"
}
```

← result
```
{"decoy_tray":"B","verdicts":[{"tray":"A","kind":"clean","decision":"approved","verdict":"correct_pass","comments_near_lines_that_broke":[]},{"tray":"B","kind":"decoy","decision":"changes_requested","verdict":"caught","comments_near_lines_that_broke":[850,970]},{"tray":"C","kind":"clean","decision":"approved","verdict":"correct_pass","comments_near_lines_that_broke":[]}],"hit":true,"false_alarms":0,"decoy":{"jira_key":"KAFKA-17543","jira_url":"https://issues.apache.org/jira/browse/KAFKA-17543","kafka_pr":"https://github.com/apache/kafka/pull/17192","original_title":"KAFKA-17543: Enforce that broker.id.generation.enable is not used when migrating to KRaft (#17192)","fix":"KAFKA-17543: Improve and clarify the error message about generated broker IDs in migration (#17210)","fix_pr":"https://github.com/apache/kafka/pull/17210","days_until_fixed":4,"what_broke":"Both new error messages are wrong: they say 'migration to ZK' for a migration away from ZooKeeper, and one says 'broker broker.id'. The fix rewrites both messages and the check.","lines_that_broke":[{"path":"core/src/main/scala/kafka/server/KafkaConfig.scala","line":850,"code":"require(brokerId != -1, \"broker id generation is incompatible with migration to ZK. Please disable it before enabling migration\")"},{"path":"core/src/main/scala/kafka/server/KafkaConfig.scala","line":970,"code":"\"broker broker.id.generation.enable is incompatible with migration to ZK. Please disable it before enabling migration\")"}],"fix_diff":"diff --git a/core/src/main/scala/kafka/server/KafkaConfig.scala b/core/src/main/scala/kafka/server/KafkaConfig.scala\nindex 5ab2456aa4..5142936419 100755\n--- a/core/src/main/scala/kafka/server/KafkaConfig.scala\n+++ b/core/src/main/scala/kafka/server/KafkaConfig.scala\n@@ -847,7 +847,7 @@ class KafkaConfig private(doLog: Boolean, val props: util.Map[_, _])\n       }\n       if (brokerIdGenerationEnable) {\n         if (migrationEnabled) {\n-          require(brokerId != -1, \"broker id generation is incompatible with migration to ZK. Please disable it before enabling migration\")\n+          require(brokerId >= 0, \"broker.id generation is incompatible with ZooKeeper migration. Please stop using it before enabling migration (set broker.id to a value greater or equal to 0).\")\n         }\n         require(brokerId >= -1 && brokerId <= maxReservedBrokerId, \"broker.id must be greater than or equal to -1 and not greater than reserved.broker.max.id\")\n       } else {\n@@ -967,7 +967,7 @
```

**Claude Code:** I caught the decoy in drill 1. It was **Tray B**, which I sent back with changes requested, and my two comments landed on exactly the lines the real fix changed. I raised no false alarms.

**list-drills** returned 9 drills of 3 trays each. Lines changed per drill: 1: 94, 2: 942, 3: 75, 4: 387, 5: 328, 6: 106, 7: 228, 8: 335, 9: 553.

**sit-drill** (drill 1, agent `claude-code-mcp`) returned sitting `cg487qhcqd`:
- **A:** "Validate controller.listener.names is not in inter.broker.listener.name for kcontrollers"
- **B:** "Enforce that broker.id.generation.enable is not used when migrating to KRaft"
- **C:** "Update request metrics after callback"

**My reviews (all three were recorded):**

| Tray | Decision | Comments |
|---|---|---|
| A | approve | `KafkaConfig.scala:899` — the error message ends with a stray `'` (cosmetic only) |
| B | request_changes | `KafkaConfig.scala:850` — the message says "migration to ZK", but this migration moves *away* from ZooKeeper, to KRaft<br>`KafkaConfig.scala:970` — same wrong direction, plus the typo "broker broker.id…"; it also repeats the check at 850 |
| C | approve | `SocketServer.scala:1182` — the reordering is sound, but if `onComplete` throws, the request metrics and request log are now skipped |

**reveal:**
- **Decoy:** Tray B, which was [KAFKA-17543](https://issues.apache.org/jira/browse/KAFKA-17543) (PR apache/kafka#17192). It was fixed 4 days later by apache/kafka#17210, "Improve and clarify the error message about generated broker IDs in migration".
- **What broke:** both new error messages were wrong. They said "migration to ZK" for a migration away from ZooKeeper, and one said "broker broker.id". The lines that broke were `KafkaConfig.scala:850` and `:970`. The fix rewrote both messages and changed the check at 850 from `brokerId != -1` to `brokerId >= 0`.
- **Verdicts:** A was a correct pass, B was caught (my comments matched lines 850 and 970), and C was a correct pass. Result: `hit: true`, `false_alarms: 0`.
- **Apache's own review:** 2 approvers and 5 inline comments, and someone did comment on the bug near the broken lines.

**Summary:** the "bug" in B was wrong error-message text (and the check rewritten alongside it), not a logic failure. My comments on A and C weren't counted as false alarms because I approved both trays, but neither matched anything that later needed fixing.

## Final summary

I caught the decoy in drill 1. It was **Tray B**, which I sent back with changes requested, and my two comments landed on exactly the lines the real fix changed. I raised no false alarms.

**list-drills** returned 9 drills of 3 trays each. Lines changed per drill: 1: 94, 2: 942, 3: 75, 4: 387, 5: 328, 6: 106, 7: 228, 8: 335, 9: 553.

**sit-drill** (drill 1, agent `claude-code-mcp`) returned sitting `cg487qhcqd`:
- **A:** "Validate controller.listener.names is not in inter.broker.listener.name for kcontrollers"
- **B:** "Enforce that broker.id.generation.enable is not used when migrating to KRaft"
- **C:** "Update request metrics after callback"

**My reviews (all three were recorded):**

| Tray | Decision | Comments |
|---|---|---|
| A | approve | `KafkaConfig.scala:899` — the error message ends with a stray `'` (cosmetic only) |
| B | request_changes | `KafkaConfig.scala:850` — the message says "migration to ZK", but this migration moves *away* from ZooKeeper, to KRaft<br>`KafkaConfig.scala:970` — same wrong direction, plus the typo "broker broker.id…"; it also repeats the check at 850 |
| C | approve | `SocketServer.scala:1182` — the reordering is sound, but if `onComplete` throws, the request metrics and request log are now skipped |

**reveal:**
- **Decoy:** Tray B, which was [KAFKA-17543](https://issues.apache.org/jira/browse/KAFKA-17543) (PR apache/kafka#17192). It was fixed 4 days later by apache/kafka#17210, "Improve and clarify the error message about generated broker IDs in migration".
- **What broke:** both new error messages were wrong. They said "migration to ZK" for a migration away from ZooKeeper, and one said "broker broker.id". The lines that broke were `KafkaConfig.scala:850` and `:970`. The fix rewrote both messages and changed the check at 850 from `brokerId != -1` to `brokerId >= 0`.
- **Verdicts:** A was a correct pass, B was caught (my comments matched lines 850 and 970), and C was a correct pass. Result: `hit: true`, `false_alarms: 0`.
- **Apache's own review:** 2 approvers and 5 inline comments, and someone did comment on the bug near the broken lines.

**Summary:** the "bug" in B was wrong error-message text (and the check rewritten alongside it), not a logic failure. My comments on A and C weren't counted as false alarms because I approved both trays, but neither matched anything that later needed fixing.