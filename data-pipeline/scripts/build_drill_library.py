"""Turn the frozen S3 library (library/decoys.json, library/controls.json) into the drill set the apps ship.

Reads Kafka history from the local bare clone (data-pipeline/raw/kafka.git) with plain `git`, nothing else.
Writes:
  packages/core/library/drill_set.json       metadata, unified diffs, fix diffs, broken lines (small)
  packages/core/library/snapshots.b64.ts     gzip+base64 of {item_id: {base: {path: text}, head: {path: text|null}}}
  packages/core/library/MANIFEST.txt         sha256 of every snapshot file, for the integrity tests

Every byte of code in a snapshot is `git show <rev>:<path>`; nothing is edited. Titles and descriptions have the
KAFKA key, PR number, reviewer lines and dates removed (they would give the answer away); the originals are kept in
the record and restored at the reveal.
"""
import json, os, re

from decoy_rule import KAFKA, Repo
from drill_writer import Cleaner, build_item as _build_item, write_library

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KAFKA_GIT = os.path.join(ROOT, "data-pipeline", "raw", "kafka.git")
LIB = os.path.join(ROOT, "data-pipeline", "library")
RESEARCH = os.path.join(os.path.dirname(ROOT), "research", "decoy", "data")
OUT = os.path.join(ROOT, "packages", "core", "library")
KREPO = Repo(KAFKA_GIT, KAFKA, strict=True)
git = KREPO.git_strict
CLEAN = Cleaner(KAFKA.title_key_re)
clean_title, clean_body = CLEAN.title, CLEAN.body


def clean_pr_body(body):
    """A GitHub PR body as a description: drop the committer checklist, review pings and links to other PRs."""
    body = re.split(r"#+\s*Committer Checklist", body or "")[0]
    body = re.sub(r"(?im)^\s*(call for review|cc|ping)\b.*$", "", body)
    body = re.sub(r"@\w[\w-]*", "", body)
    body = re.sub(r"\[[^\]]*\]\(https?://github\.com/apache/kafka/pull/\d+[^)]*\)", "an earlier pull request", body)
    body = re.sub(r"https?://github\.com/apache/kafka/pull/\d+(#\S*)?", "an earlier pull request", body)
    body = re.sub(r"(?im)^\s*follow up to an earlier pull request\s*$", "", body)
    return clean_body(body.replace("\r\n", "\n"))


def build_item(kind, sha, meta, snapshots):
    return _build_item(KREPO, CLEAN, kind, sha, meta, snapshots, f"{kind[0]}{meta['pr']}")


def main():
    decoys = json.load(open(os.path.join(LIB, "decoys.json")))
    controls = json.load(open(os.path.join(LIB, "controls.json")))
    scored = {}
    for ln in open(os.path.join(ROOT, "data-pipeline", "kafka_reviews", "scored.jsonl")):
        r = json.loads(ln)
        scored[r["pr"]] = r
    full = {c["pr"]: c for c in json.load(open(os.path.join(ROOT, "data-pipeline", "handcheck", "handcheck_calls.json")))}
    anchors = {}
    for ln in open(os.path.join(ROOT, "data-pipeline", "handcheck", "anchors.jsonl")):
        r = json.loads(ln)
        anchors[r["pr"]] = r
    notes = json.load(open(os.path.join(LIB, "reveal_notes.json")))
    pr_bodies = json.load(open(os.path.join(ROOT, "data-pipeline", "kafka_reviews", "pr_bodies.json")))
    snapshots, items, batches = {}, [], []
    for d in sorted(decoys, key=lambda x: x["B_date"]):
        rec = build_item("decoy", d["B"], d, snapshots)
        if not rec["description"]:
            rec["description"] = clean_pr_body(pr_bodies.get(str(d["pr"]), ""))
        broken_paths = sorted({b["path"] for b in d["broken"]})
        fsubj = git("log", "-1", "--format=%s", d["F"]).strip()
        fpr = re.search(r"\(#(\d+)\)\s*$", fsubj)
        s = scored.get(d["pr"], {})
        rec.update({
            "key": d["key"],
            "fix": {
                "sha": d["F"],
                "pr": int(fpr.group(1)) if fpr else None,
                "date": d["F_date"],
                "subject": d["F_subject"],
                "diff": git("diff", "-U3", "-M", d["F"] + "^", d["F"], "--", *broken_paths),
            },
            "days_to_fix": d["days_B_to_F"],
            "broken": [{"path": b["path"], "line": b["line"], "text": b["text"]} for b in d["broken"]],
            "bug_note": notes[str(d["pr"])],
            "hand_check": d["hand_check"],
            "kafka_review": {
                "approvers": len(s.get("approvers", [])),
                "inline_comments": s.get("n_inline_nonauthor", 0),
                "comment_near_broken_lines": bool(anchors[d["pr"]]["reanchored_hit"]),
                "comment_about_the_bug": (full.get(d["pr"], {}).get("full_about") or full.get(d["pr"], {}).get("about_bug")) or None,
            },
        })
        items.append(rec)
        mine = [c for c in controls if c["pairs_with_decoy_sha"] == d["B"]]
        for c in mine:
            crec = build_item("control", c["sha"], c, snapshots)
            if not crec["description"]:
                crec["description"] = clean_pr_body(pr_bodies.get(str(c["pr"]), ""))
            crec.update({"pairs_with": rec["item_id"], "era_matched": c["era_matched"]})
            items.append(crec)
        if len(mine) >= 2:
            batches.append({"decoy": rec["item_id"], "controls": [f"c{c['pr']}" for c in mine[:2]]})
    head_sha = git("rev-parse", "trunk").strip()
    drill_set = {
        "source": "apache/kafka (Apache-2.0); fixes from Apache Jira KAFKA",
        "kafka_head": head_sha,
        "rule": "data-pipeline/library/RULE.md (frozen 2026-12-15)",
        "items": items,
        "batches": batches,
    }
    raw_len, b64_len = write_library(OUT, drill_set, snapshots, "data-pipeline/scripts/build_drill_library.py",
                                     "Kafka files (Apache-2.0)")
    # The measured history: the 39 approved primary-set changes, for the Jira app's "Slipped past review" field.
    issues = {i["key"]: i["fields"] for i in json.load(open(os.path.join(ROOT, "data-pipeline", "kafka_reviews", "jira", "primary_issues.json")))["issues"]}
    history = []
    for r in scored.values():
        if not (r.get("primary") and r.get("approved")):
            continue
        f = issues[r["key"]]
        fpr = re.search(r"\(#(\d+)\)\s*$", r["F_subject"])
        history.append({
            "key": r["key"],
            "summary": f["summary"],
            "bug_created": f["created"][:10],
            "introduced_by_pr": r["pr"],
            "introduced_subject": r["B_subject"],
            "introduced_on": r["B_date"][:10],
            "fixed_by_pr": int(fpr.group(1)) if fpr else None,
            "fixed_on": r["F_date"][:10],
            "approvals": len(r["approvers"]),
            "lines_that_broke": len(r["broken"]),
            "comment_near_lines": bool(anchors[r["pr"]]["reanchored_hit"]),
        })
    history.sort(key=lambda h: h["fixed_on"])
    json.dump({"source": "research PREREG + full re-anchor (data-pipeline/handcheck)", "rows": history}, open(os.path.join(OUT, "kafka_history.json"), "w"), indent=1)
    print(f"history={len(history)} missed={sum(not h['comment_near_lines'] for h in history)}")
    print(f"items={len(items)} batches={len(batches)} raw={raw_len} b64={b64_len}")


if __name__ == "__main__":
    main()
