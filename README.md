# Decoy

Airport baggage screeners are tested by projecting a threat image into a real bag in the live queue, then telling the
screener at once whether they saw it. Decoy does that for code review. It takes a change from Apache Kafka's history
that later needed a bug fix and deals it into Bitbucket as one of three pull requests, next to two real changes that
never needed one. When you have decided all three, it shows which one it was, the lines the real fix later changed,
the Kafka Jira key, and how many days the bug went unnoticed. You get hits and false alarms, never one score, and only
you see yours. The reason: **Apache Kafka reviewers approved 21 of 39 small changes that later needed a bug fix without
a comment within three lines of the code that broke** (measured here; `pnpm measure` re-scores it).

## Judge path (about three minutes)

You need a Bitbucket Cloud workspace on any plan. No workspace? Create a free one at bitbucket.org first (about a
minute).

1. Install **Decoy** into the workspace (install link in the submission).
2. Open any repository and choose **Decoy** in its sidebar.
3. Press **Sit a 10-minute review drill**. Decoy creates a private repository `kafka-sandbox`, commits the real Kafka
   files and opens three pull requests, each targeting its own `drill/base-*` branch. A progress bar shows each step;
   it takes about 30 seconds.
4. Review the three pull requests in Bitbucket as you normally would: comment on lines, then **Approve** or
   **Request changes**.
5. Back in Decoy, press **Show my result** (or open the Decoy panel on any of the three pull requests). You see
   "You caught it" or "You missed it", the diff with the lines the fix later changed lit up, your comment markers, the
   Kafka bug and its fix, and how many days it went unnoticed.

Optional, in Jira: install **Decoy for Jira**, open its page from Apps and press **Add the 39 bugs to Jira**. Project
KRH gets one work item per measured bug, each with a **Slipped past review** field;
`"Slipped past review.Outcome" = missed` finds the 21. Ask the Rovo agent **Drill coach** about any of them, for
example "Why did KAFKA-16946 get through review?".

Coding agents: Decoy for Jira has an MCP server at `https://mcp.atlassian.com/forge/63ecb295-43fe-45b1-abea-a20051616ba9`
with `list-drills`, `sit-drill`, `submit-review`, `reveal`, `team-counts` and `deal-files`. An org admin first turns
it on in admin.atlassian.com: the site → Connected apps → Decoy for Jira → Tools → "Expose tools to MCP-compatible
apps". Then, for example, `claude mcp add --transport http decoy <that URL>` and approve the consent once.

### Practice drills and blind drills
- **Practice** (the judge path): you ask for a drill, so you know one of the three is the decoy. Each pull request
  says it's part of your drill. The three are blind to each other: same author, same branch naming, no labels.
- **Blind, in the review queue:** with "Send drills to everyone's review queue" on, a daily job gives each member one
  drill every two weeks, with them as reviewer. Those pull requests carry only the change's own title and
  description, and with a volunteer drill author they open in a teammate's name, so nothing marks them as drills.

Drills never ship: every drill pull request targets a `drill/base-*` branch in the sandbox repository. On Bitbucket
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
  │ Drill room (repository sidebar page)           │        │ Kafka review history (global page)             │
  │ Result panel on each drill pull request         │        │ "Slipped past review" custom field + JQL      │
  │ "Start reading at" card (Dealer)                │        │ Rovo agent "Drill coach" + 7 actions           │
  │ Review drills (workspace page)                  │        │ rovo:mcp: list-drills, sit-drill,              │
  │ merge check · reviewer-status + merged triggers │        │   submit-review, reveal, team-counts,          │
  │ daily dealing job · Forge storage               │        │   deal-files · Forge storage                   │
  └─────────────────────────────────────────────────┘        └────────────────────────────────────────────────┘
          │ as the app, or as the volunteer drill author
          ▼
  Bitbucket: kafka-sandbox repository, drill/base-* branches, three pull requests per drill
```

One engine behind every surface: the result panel, the team totals, the Rovo actions and the MCP tools all call
`packages/core`, and the same code re-scores the Kafka measurement. Neither app sends data outside Atlassian (no
egress), and both are eligible for Runs on Atlassian.

- `packages/core`: TypeScript, functional, no Forge imports. Jest with ts-jest and a 100% coverage gate.
- `packages/bitbucket-app`: Forge app with Custom UI in Svelte, styled with Tailwind mapped onto Atlassian design
  tokens, so light and dark follow Bitbucket. Playwright page objects in `e2e/pages`, specs in `e2e/specs`, axe on
  every screen at 375, 768, 1280 and 1440 px, light and dark.
- `packages/jira-app`: Forge app for the field, Rovo and MCP, same UI setup.
- `data-pipeline`: the measurement and the library, in Python over a local clone of apache/kafka.

## How it differs from what came before
- **Bebugging and error seeding** plant made-up faults to estimate how many remain. Every Decoy decoy is a real change
  that a later fix proved broken, picked by a rule frozen before anyone looked at a decoy.
- **Mutation testing** breaks code to check that tests fail. Decoy checks that people, and agents, notice.
- **Announced drills** tell you it's a drill. In the review queue, Decoy's drills are blind and mixed with clean
  changes, and scored as hits and false alarms, the way threat-image projection scores screeners.

## The rules Decoy keeps
1. Your results go only to you. There is no admin view of a person and no export with names.
2. Team totals appear only once three people have finished a drill.
3. Drills sent to the queue are capped at one per person every two weeks; each change is under 150 lines of
   non-test source; a drill takes about ten minutes.
4. Drills never ship (sandbox repository, `drill/base-*` targets).
5. Decoy stores where comments sit, never what they say. Account ids are stored only as salted hashes next to results.

See PRIVACY.md and TERMS.md.

## Reproducing the results

```bash
pnpm install
pnpm measure            # re-scores the 120 Kafka PRs with the app's engine from the committed copies of their public
                        # GitHub reviews; prints 23 of 39 (pre-registered), 21 of 39 (every row re-anchored), MATCH
python3 data-pipeline/kafka_reviews/scripts/score_reviews.py   # fetches the reviews from GitHub again (needs gh)
pnpm test               # engine, library integrity, Kafka parity, services on an in-memory Bitbucket and Jira
pnpm --filter @decoy/core run agent-bench -- --cached   # re-scores the stored Claude Code sittings
pnpm library            # rebuilds the drill library from data-pipeline/raw/kafka.git (clone apache/kafka there)
```

- The selection rule was written before any review data was fetched: `data-pipeline/kafka_reviews/PREREG.md`. The
  result and its deviations: `data-pipeline/kafka_reviews/RESULT.md`, `data-pipeline/handcheck/HANDCHECK.md`.
- The library rule was frozen before any decoy was read: `data-pipeline/library/RULE.md`; what it produced and what it
  rejected: `LIBRARY.md`, `REJECTED.md`.
- Every snapshot is `git show <sha>:<path>`; `packages/core/library/MANIFEST.txt` holds their hashes and a test
  checks them.
- Every figure in the submission is listed with its source file in `CLAIMS.md`.

Drill content is from the Apache Kafka project under the Apache License 2.0 (`packages/core/library/NOTICE`). Decoy's
own code is MIT.
