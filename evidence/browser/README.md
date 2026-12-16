Production screenshots (to be captured in the browser, as Chris, after the redesign). File names:

1. `01-workspace-welcome.png`: workspace → Apps → Decoy, no drill yet (team card + "Sit a review drill").
2. `02-setting-up.png`: the progress bar with one pull request open and two waiting.
3. `03-three-prs.png`: "Review the three pull requests", one approved, "Review next" on the next one, result button disabled.
4. `04-pr-panel-waiting.png`: a drill pull request's Decoy panel, "Part of your review drill: N of 3 done".
5. `05-result-caught.png` or `05-result-missed.png`: the result with the You / Kafka's reviewers / Claude Code strip.
6. `06-result-fix.png`: the same after "Show the fix".
7. `07-pr-panel-result.png`: the result in a drill pull request's panel.
8. `08-start-with-this-file.png`: the card on a multi-file non-drill pull request with two reviewers.
9. `09-jira-page.png`: Jira → Apps → Decoy, after loading (success message, ten rows).
10. `10-jira-jql.png`: the issue search `"Slipped past review.Outcome" = missed` showing 21.
11. `11-drill-coach.png`: Rovo Drill coach answering about a KAFKA key, opening with the bucket sentence.

Playwright captures of every screen (fixtures, all widths, light and dark) are produced by
`pnpm --filter @decoy/bitbucket-app e2e` and `pnpm --filter @decoy/jira-app e2e`.
