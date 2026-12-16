# Decoy

Airport baggage screeners are tested by projecting a threat image into a real bag, then telling the screener at once
whether they saw it. Decoy does that for code review. It takes a change from Apache Kafka's history
that later needed a bug fix and deals it into Bitbucket as one of three pull requests, next to two real changes that
never needed one. When you have decided all three, it shows which one it was, the lines the real fix later changed,
the Kafka Jira key, and how many days the bug went unnoticed, next to what Kafka's own reviewers did on that same change
and what Claude Code did. Kafka's reviewers approved all 11 bugs in the library and commented on the bug in only 3.
Across 39 small Kafka changes that later needed a fix, **21 were approved without a review comment within three lines
of the code that broke** (measured here; `pnpm measure` re-scores it). The same pre-registered measurement on Apache
Flink gives 14 of 20, and on Apache Spark 83 of 130 (automatic rule; `data-pipeline/other_repos/RESULT.md`).

The drill page offers two libraries: Apache Kafka (9 drills, the default) and Apache Commons Lang (27 drills, built
from Lang's history by the same rule with `pnpm decoy-library`). **Send me a surprise drill** deals one drill into your
own review queue, unmarked, so you meet it the way a team member would.

## Install

- **[Install Decoy for Bitbucket](https://developer.atlassian.com/console/install/99d041c2-0f5b-4c8a-ad7c-3d2bfbfdb01a?signature=AYABeBSHxUDqyUnGZ6gvBSkMylgAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBXvhySDfH8jC%2FpTF4tsVNMgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDBqHadU20gFnUD4MuQIBEIA7teDBVLw6AeLERg5J8XQHp4iGvdqH5iBTCjB63zm%2BR2P%2B3jNWemDRk0VeP%2FxvyrP0ra2YVAck%2BS3dfu4AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgG4PEm743FYT%2FvJb768n6UGAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMxug%2B9lViOu%2Fiej%2F0AgEQgDv2%2Fj1K4A8Wr5SO0o7GVKsAdBB1gSYBNiDjvqgy7jw%2FqTEJUJSVMnpMUpmtbUva3onWt2FIwD6dIU7fMAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfieI8Hji1ebWKJzIkWjUzkAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxl3CU76jh63NcVxHsCARCAO0HkJ3Bu0m1X2teBXVRn7n%2Fladu8UHOlkrBSlNgIYHy3tfjyJGsmilpu5Kc1KtBcQnAbDwOFIMyIMo3IAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGiAlRvHu4BynRHpErTZM33%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLTSiSy3%2Br3UY19P7t6XeCzYcnsNP1sZ34ASXSCXZLXpwPwz0SURT%2Bqk4yBAR2%2Fc6F1eY9K7DbTTbmvswla26ftZgs%3D&product=bitbucket)** (the drill; any Bitbucket Cloud workspace, a free one works)
- **[Install Decoy for Jira](https://developer.atlassian.com/console/install/63ecb295-43fe-45b1-abea-a20051616ba9?signature=AYABeMTj%2FhdL33ZXqynzE9PGx%2B8AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBHpwEbAHden1pyrcufJLDxwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNQClg7q8lM4USQEWwIBEIA7HgTko%2B7gP8F8UTA%2F9AE3TZOPBbGR6rskHkx4d7CAXX2WfJS08jiEMWg7HY6oLOiXecHBHX0ad1hsDXUAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE%2B5SfHep1Z7h6kHIu2033BAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMAl1qkCBfOzRbLfvQAgEQgDvYxsGCAtvktCj9UXRPJobqvx3pASfeQxc0YU2vHLCXsOdvu9S6raU%2BIOATrqVfG8GDGt3iP5GCA8UVWQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEASB%2BI7Bob%2BdzF6Ly8URFrQMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwSJXqlfWys9DLnIAkCARCAOyH5lZn85HgZOPlwmhLT%2Bz18V0YlQxBWLxlmdKClDfpyD5EZF3WONStOFLyQ%2FlS1E5R57OD592uiiHqNAgAAAAAMAAAQAAAAAAAAAAAAAAAAAAgHeAXvINtNxAllfGogiUb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJW9F1KQfC8T7olo%2Bx4q81DTLSxVwJ3%2BXlEVpWxGu7TfbZuZ0Uu3Tds6Qo7ETI0TYzLcLU7IWJ762CnfMsd9RAs6%2F8%3D&product=jira)** (optional: the 39 measured bugs as work items, the Drill coach Rovo agent and the MCP server)

Demo video: https://youtu.be/Ozx9mL9npWU

## Judge path (about five minutes)

You need a Bitbucket Cloud workspace on any plan. No workspace? Create a free one at bitbucket.org first (about a
minute).

1. Install **Decoy** into the workspace (install link at the top of the submission).
2. Open **Decoy** from the workspace's Apps menu (or from any repository's sidebar).
3. Under **Drills from**, keep **Apache Kafka · 9 drills** or pick **Apache Commons Lang · 27 drills**, then press
   **Sit a review drill**. Decoy creates a private repository (`kafka-sandbox`, or `commons-lang-sandbox` for Lang),
   commits the real files and opens three pull requests, each targeting its own `drill/base-*` branch. A progress bar
   shows each step; it takes about a minute, and the pull requests appear as they're ready.
4. Review the three pull requests in Bitbucket as you normally would: comment on lines, then **Approve** or
   **Request changes**.
5. Back in Decoy the result appears on its own once all three are decided (it also shows in the Decoy panel on each of
   the three pull requests). You see "You caught it" or "You missed it", then the same change through three reviews
   (you, Kafka's real reviewers, Claude Code), how many days the bug went unnoticed, and the diff with the lines the
   fix later changed marked. A Lang drill shows your review and the bug's lifetime, with links to its LANG issue and
   the apache/commons-lang commits.
6. Press **Send me a surprise drill** on the same page. Decoy deals one drill into your own review queue, with you as
   reviewer, the changes' own titles and descriptions, ordinary branch names and no Decoy panel. It will show up in
   your pull requests like any other review; review it normally. Once all three are decided, the drill page and the
   panel on each pull request show the result, scored the same way. One at a time per person.

Optional, in Jira: install **Decoy for Jira**, open its page from Apps and press **Add the 39 bugs to Jira**. Project
KRH gets one work item per measured bug, each with a **Slipped past review** field;
`"Slipped past review.Outcome" = missed` finds the 21. Ask the Rovo agent **Drill coach** about any of them, for
example "Why did KAFKA-16946 get through review?".

Coding agents: Decoy for Jira has an MCP server at `https://mcp.atlassian.com/forge/63ecb295-43fe-45b1-abea-a20051616ba9`
with `list-drills`, `sit-drill`, `submit-review`, `reveal`, `team-counts` and `deal-files`. An org admin first turns
it on in admin.atlassian.com: the site → Connected apps → Decoy for Jira → Tools → "Expose tools to MCP-compatible
apps". Then, for example, `claude mcp add --transport http decoy <that URL>` and approve the consent once. A live
sitting against the production app, Claude Code catching drill 1 over MCP, is in `evidence/mcp/TRANSCRIPT.md`.

### Practice drills, and drills in the review queue
- **Practice** (the judge path): you ask for a drill, so you know one of the three had the bug, but not which. The
  three look alike: same author, same branch naming, each with the change's own title and description.
- **In the review queue** (a team setting): a daily job gives each member one drill every two weeks, with them as
  reviewer. These carry the change's own title and description, ordinary branch names (a feature branch into a
  `trunk-…` base), show no Decoy panel until decided, and open in a volunteer teammate's name (in the app's name when
  nobody has volunteered). **Send me a surprise drill** deals one of these to you at once, by the daily job's own code
  (`deal_blind` in `packages/bitbucket-app/src/dealing.ts`), so one person can sit a blind drill too.

Drills never ship: every drill pull request targets a base branch Decoy created in the sandbox repository
(`drill/base-*`, or `trunk-*` for queue drills). On Bitbucket Premium, where custom merge checks are enforced, the
check "Drills never merge" blocks them as a second layer.

## Architecture

```
                       ┌──────────────────────────── packages/core ─────────────────────────────┐
  apache/kafka git ──► │ drill library (11 decoys, 19 controls, frozen rule)  score · deal · batch │ ◄── pnpm measure
  commons-lang git ──► │ second library (27 drills, pnpm decoy-library)                            │
  GitHub reviews   ──► │ Kafka history (39 approved changes)   guards · rates · diff · agent       │     (MATCH)
                       └───────────────▲──────────────────────────────────────▲──────────────────┘
                                       │                                      │
        packages/bitbucket-app (Forge) │                                      │ packages/jira-app (Forge)
  ┌────────────────────────────────────┴──────────┐        ┌──────────────────┴─────────────────────────────┐
  │ Drill room (repository sidebar page)           │        │ Kafka review history (global page)             │
  │ Result panel on each drill pull request         │        │ "Slipped past review" custom field + JQL      │
  │ "Start with this file" card (Dealer)           │        │ Rovo agent "Drill coach" + 7 actions           │
  │ Review drills (workspace page)                  │        │ rovo:mcp: list-drills, sit-drill,              │
  │ merge check · reviewer-status + merged triggers │        │   submit-review, reveal, team-counts,          │
  │ daily dealing job · surprise drill · storage    │        │   deal-files · Forge storage                   │
  └─────────────────────────────────────────────────┘        └────────────────────────────────────────────────┘
          │ as the app, or as the volunteer drill author
          ▼
  Bitbucket: kafka-sandbox / commons-lang-sandbox repositories, drill/base-* branches, three pull requests per drill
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
2. Team totals are a team feature: they appear only once three people have finished a drill.
3. Drills sent to the queue are capped at one per person every two weeks; each change is under 150 lines of
   non-test source.
4. Drills never ship (sandbox repository, `drill/base-*` targets).
5. Decoy stores where comments sit, never what they say. Account ids are stored only as salted hashes next to results.

See PRIVACY.md and TERMS.md.

## Drills from your own repository

`pnpm decoy-library` builds a drill library from any git repository with the rule that built Kafka's, so a team can
sit drills made from its own past bugs. It finds fix commits (an issue key with fix or bug wording, or `fix #123`;
`--fix-pattern` sets your own), blames every line each fix deleted or changed back to the one commit that wrote them
all (strict SZZ), keeps the small ones whose broken lines are that commit's own additions, and draws two clean
controls per bug: same module, similar size, every line still in place today, never named by a later commit. It
writes the same three files the apps load, plus `LIBRARY-REPORT.md`.

```bash
pnpm decoy-library --repo ../your-service --since 2022-01-01 --src-ext .ts,.tsx --out libraries/your-service
DECOY_LIBRARY=libraries/your-service pnpm build     # both apps now deal your team's drills; plain pnpm build is Kafka
```

The report gives the funnel at every step (fix commits found, why each was excluded, how many survived each filter,
how many controls were tried and drawn, how many are era-matched) and lists every drill with its bug key and how long
the bug lived. `--github owner/repo` reads pull request approvals with `gh` and requires one from someone other than
the author, as Kafka's rule does; `--bug-keys` takes a Jira export so only Bug issues count; `--issue-url`,
`--commit-url` and `--pr-url` give the reveal its links. In a team build the apps name your repository and leave out
the row comparing you with Kafka's reviewers.

`examples/commons-lang/` is a run on Apache Commons Lang: 284 fix commits since 2013, 45 bug-introducing changes found
by strict SZZ, 27 drills. The default build ships it as the second library (`packages/core/libraries/commons-lang`,
added with `node packages/core/scripts/bundle_library.js`, which checks every snapshot against `MANIFEST.txt` and
re-packs them with brotli: 33.1 MB of files in 0.73 MB). A `DECOY_LIBRARY` build ships the team's library alone. Run with `--profile kafka` on the Kafka clone, the command reproduces Kafka's decoys and
controls byte for byte (`python3 data-pipeline/scripts/kafka_parity.py <out>`).

## Reproducing the results

```bash
pnpm install
pnpm measure            # re-scores the 120 Kafka PRs with the app's engine from the committed copies of their public
                        # GitHub reviews; prints 23 of 39 (pre-registered), 21 of 39 (every row re-anchored), MATCH
python3 data-pipeline/kafka_reviews/scripts/score_reviews.py   # fetches the reviews from GitHub again (needs gh)
pnpm test               # engine, library integrity, Kafka parity, services on an in-memory Bitbucket and Jira
pnpm --filter @decoy/core run agent-bench -- --cached     # re-scores the stored Claude Code sittings
pnpm --filter @decoy/core run agent-controls -- --cached  # the no-hint and all-clean control runs
pnpm library            # rebuilds the drill library from data-pipeline/raw/kafka.git (clone apache/kafka there)
python3 data-pipeline/scripts/test_repo_library.py         # the library rule and pnpm decoy-library on a known history
(cd packages/bitbucket-app && node ../../scripts/forge-dry-bundle.js)  # the Forge function archive, bundled locally
```

- The selection rule: `data-pipeline/kafka_reviews/PREREG.md`. The
  result and its deviations: `data-pipeline/kafka_reviews/RESULT.md`, `data-pipeline/handcheck/HANDCHECK.md`.
- Flink and Spark: pre-registered in `data-pipeline/other_repos/PREREG.md` before either was cloned; result in
  `data-pipeline/other_repos/RESULT.md`; `pnpm --filter @decoy/core run measure-other` re-scores both.
- The library rule was frozen before any decoy was read: `data-pipeline/library/RULE.md`; what it produced and what it
  rejected: `LIBRARY.md`, `REJECTED.md`.
- Every snapshot is `git show <sha>:<path>`; `packages/core/library/MANIFEST.txt` holds their hashes and a test
  checks them.
- Every figure in the submission is listed with its source file in `CLAIMS.md`.

Drill content is from the Apache Kafka and Apache Commons Lang projects under the Apache License 2.0
(`packages/core/library/NOTICE`, `packages/core/libraries/commons-lang/NOTICE`). Decoy's own code is MIT.
