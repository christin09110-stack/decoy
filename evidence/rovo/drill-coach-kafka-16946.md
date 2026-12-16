# Drill coach, Rovo chat on one-atlas-zbcj (production install), 2026-12-16

Question: "Why did KAFKA-16946 get through review?"

Answer (as relayed from the browser session; screenshot `drill-coach-kafka-16946.jpg`): it got through despite one
approval and a review comment within 3 lines of the broken code; the new `HOST_PORT_PATTERN` allows only letters,
digits, '+', '-' and '.' before `://`, so listener names with underscores such as `SASL_PLAINTEXT://host:9092` fail to
parse; `clients/.../common/utils/Utils.java` line 97; found and fixed 14 days later.

Every fact in the answer comes from the `explain-bug` action's output (`packages/jira-app/src/index.ts`,
`tool_explain_bug`). After this run the action gained a `bucket` sentence (one of the 18 that commented vs one of the
21 that didn't), and the agent prompt asks for single backticks around identifiers.
