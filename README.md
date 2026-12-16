# Decoy

Airports test baggage screeners by projecting a threat image into a real bag in the live queue, then telling the
screener at once whether they saw it. Decoy does that for code review. It takes a change from Apache Kafka's history
that later needed a bug fix, deals it into Bitbucket as one of three pull requests next to two real changes that never
needed one, and when you have decided all three it shows which it was, the lines the fix later changed, the Kafka Jira
key and how many days the bug went unnoticed. Scoring is hits and false alarms, never one number, and only you see
yours. The reason: **Apache Kafka reviewers approved 21 of 39 changes that later needed a bug fix without a comment on
the lines that broke** (measured here, reproducible with one command).

## Judge path (about three minutes)

You need a Bitbucket Cloud workspace on any plan. No workspace? Create a free one at bitbucket.org first (about a
minute).

1. Install **Decoy** into the workspace (install link in the submission).
2. Open any repository, choose **Decoy** in the left menu. The drill room opens on the Kafka figure.
3. Press **Sit a drill**. Decoy creates a private repository `decoy-drill-kafka`, commits the real Kafka files and opens
   three pull requests, each targeting its own `drill/base-*` branch (about 30 seconds, with a progress bar).
4. Review the three trays in Bitbucket as you normally would: comment on lines, then **Approve** or **Request changes**.
5. Back in the drill room (or the **Decoy** panel on any of the three pull requests), the reveal opens: which tray was
   the decoy, the diff with the later-fixed lines lit, your comment markers, the Kafka bug and fix, days until it was
   found, your hits and false alarms, and where in the file order the bug sat.
6. Optional fourth minute: install **Decoy for Jira** on your Jira site. Its page loads the 39 measured Kafka bugs as
   work items with a **Slipped past review** field (`"Slipped past review.Outcome" = missed` finds the 21), and the Rovo agent **Drill coach**
   explains any of them. Coding agents sit the same drills through the app's MCP server.

Drills never ship: every drill pull request targets a `drill/base-*` branch in a sandbox repository. On Bitbucket
Premium the merge check "Drills never merge" blocks them as a second layer.

## Architecture

```
                       ┌──────────────────────────── packages/core ─────────────────────────────┐
  apache/kafka git ──► │ drill library (11 decoys, 19 controls, frozen rule)  score · deal · batch │ ◄── pnpm measure
  GitHub reviews   ──► │ Kafka history (39 approved changes)   guards · rates · diff · agent       │     (MATCH)
                       └───────────────▲──────────────────────────────────────▲──────────────────┘
                                       │                                      │
        packages/bitbucket-app (Forge) │                                      │ packages/jira-app (Forge)
  ┌────────────────────────────────────┴──────────┐        ┌──────────────────┴─────────────────────────────┐
  │ Drill room (repo menu page)    Svelte+Tailwind │ signed │ Kafka review history (global page)             │
  │ Reveal (PR overview panel)                     │ ─────► │ "Slipped past review" custom field + JQL      │
  │ Your hand / Dealer (PR card)                   │ team   │ Rovo agent "Drill coach" + 7 actions           │
  │ Drills (workspace page)                        │ counts │ rovo:mcp: list-drills, sit-drill,              │
  │ merge check, reviewer-status + merged triggers │ (HMAC) │   submit-review, reveal, team-counts, deal-files│
  │ KVS: batches (sealed tray map), sittings       │        │ webtrigger (receives counts)                   │
  └────────────────────────────────────────────────┘        └────────────────────────────────────────────────┘
          │ asApp / asUser (volunteer drill author)
          ▼
  Bitbucket: decoy-drill-kafka repo, drill/base-* branches, 3 PRs per sitting
```

One engine behind every surface: the reveal panel, the team counts, the Rovo actions and the MCP tools all call
`packages/core`, and the same code reproduces the Kafka measurement.

- `packages/core`: TypeScript, functional, no Forge imports. Jest with ts-jest, 100% coverage gate.
- `packages/bitbucket-app`: Forge app with Custom UI in Svelte, Tailwind with its own tokens (the X-ray console).
  Playwright page objects in `e2e/pages`, specs in `e2e/specs`, axe on every screen, phone and desktop, light and dark.
- `packages/jira-app`: Forge app for the field, Rovo and MCP.
- `data-pipeline`: the measurement and the library, in Python over a local clone of apache/kafka.

## Reproducing the results

```bash
pnpm install
pnpm measure            # re-scores all 120 Kafka PRs with the app's engine; prints 23 of 39 (pre-registered),
                        # 21 of 39 (every row re-anchored by hand), and MATCH
pnpm test               # engine, library integrity, Kafka parity, services on an in-memory Bitbucket
pnpm --filter @decoy/core run agent-bench -- --cached   # re-scores the stored Claude Code sittings
pnpm library            # rebuilds the drill library from data-pipeline/raw/kafka.git (clone apache/kafka there)
```

- The selection rule was written before any review data was fetched: `data-pipeline/kafka_reviews/PREREG.md`. The
  result and its deviations: `data-pipeline/kafka_reviews/RESULT.md`, `data-pipeline/handcheck/HANDCHECK.md`.
- The library rule was frozen before any decoy was read: `data-pipeline/library/RULE.md`; what it produced and what it
  rejected: `LIBRARY.md`, `REJECTED.md`.
- Every snapshot is `git show <sha>:<path>`; `packages/core/library/MANIFEST.txt` holds their hashes and a test
  checks them.
- Every figure used in the submission is listed with its source file in `CLAIMS.md`.

Drill content is from the Apache Kafka project under the Apache License 2.0 (`packages/core/library/NOTICE`). Decoy's
own code is MIT.
