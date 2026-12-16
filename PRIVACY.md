# Decoy privacy policy

Decoy is two Forge apps, Decoy (Bitbucket) and Decoy for Jira. Both run on Atlassian's Forge platform. Neither sends
data anywhere outside Atlassian: they declare no external network access.

## What Decoy stores, and where
Everything is kept in Forge storage on your own Atlassian site or workspace.

- **Drill records:** which three Kafka changes you were given, the pull request numbers, and which one was the decoy.
- **Results:** for each finished drill, whether the decoy was caught, how many clean pull requests were flagged, and
  where in the file list the bug sat. Your account id is stored only as a salted hash next to your results.
- **Comment positions:** the file and line number of your inline comments on drill pull requests, used for scoring.
  Comment text is never read into storage.
- **Settings:** whether drills are sent to the review queue, and who volunteered as drill author (their account id,
  needed to open pull requests in their name for two weeks).
- **Jira:** the 39 Kafka work items and their "Slipped past review" values live in your Jira project like any other
  work items.

## Who can see what
Your drill results are shown only to you. Team totals are shown only once three people have finished a drill, and never
with names. Nothing is exported.

## What Decoy writes to your workspace
A private repository called `kafka-sandbox` containing unmodified Apache Kafka files (Apache License 2.0), its branches
and the drill pull requests. In Jira, the project KRH and its work items when you press "Add the 39 bugs to Jira".

## Removing data
Uninstalling the app deletes its Forge storage. The `kafka-sandbox` repository and the KRH project are ordinary
Bitbucket and Jira content; delete them like any other.

Contact: the support address listed on the app's listing page.
