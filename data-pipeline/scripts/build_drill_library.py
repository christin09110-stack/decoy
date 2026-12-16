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
import base64, gzip, hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KAFKA = os.path.join(ROOT, "data-pipeline", "raw", "kafka.git")
LIB = os.path.join(ROOT, "data-pipeline", "library")
RESEARCH = os.path.join(os.path.dirname(ROOT), "research", "decoy", "data")
OUT = os.path.join(ROOT, "packages", "core", "library")


def git(*args, ok_fail=False):
    r = subprocess.run(["git", "--git-dir", KAFKA, *args], capture_output=True)
    if r.returncode != 0:
        if ok_fail:
            return None
        sys.exit(f"git {' '.join(args)} failed: {r.stderr.decode()[:400]}")
    return r.stdout.decode("utf-8", errors="strict")


KEY_RE = re.compile(r"\b(?:KAFKA|kafka|Kafka)-\d+\b")
PR_RE = re.compile(r"\(?#\d{3,6}\)?")
DROP_LINE = re.compile(r"^\s*(Reviewers?:|Co-authored-by:|Signed-off-by:|Author:|JIRA:|Jira:|https?://\S*(issues\.apache|github\.com/apache))", re.I)
DATE_RE = re.compile(r"\b(19|20)\d\d-\d\d-\d\d\b")


def clean_title(subject):
    t = KEY_RE.sub("", subject)
    t = PR_RE.sub("", t)
    t = re.sub(r"^\s*(MINOR|HOTFIX|TRIVIAL)\s*[:;-]\s*", "", t, flags=re.I)
    t = re.sub(r"^\s*[:;,-]+\s*", "", t).strip()
    t = re.sub(r"\s{2,}", " ", t)
    return (t[:1].upper() + t[1:]) if t else "Change"


def clean_body(body):
    lines = []
    for ln in body.splitlines():
        if DROP_LINE.match(ln):
            continue
        ln = DATE_RE.sub("", PR_RE.sub("", KEY_RE.sub("", ln))).rstrip()
        lines.append(ln)
    text = "\n".join(lines).strip()
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text[:1200]


def clean_pr_body(body):
    """A GitHub PR body as a description: drop the committer checklist, review pings and links to other PRs."""
    body = re.split(r"#+\s*Committer Checklist", body or "")[0]
    body = re.sub(r"(?im)^\s*(call for review|cc|ping)\b.*$", "", body)
    body = re.sub(r"@\w[\w-]*", "", body)
    body = re.sub(r"\[[^\]]*\]\(https?://github\.com/apache/kafka/pull/\d+[^)]*\)", "an earlier pull request", body)
    body = re.sub(r"https?://github\.com/apache/kafka/pull/\d+(#\S*)?", "an earlier pull request", body)
    body = re.sub(r"(?im)^\s*follow up to an earlier pull request\s*$", "", body)
    return clean_body(body.replace("\r\n", "\n"))


def files_of(sha):
    out = git("show", "--name-status", "--no-renames", "--format=", sha)
    files = []
    for ln in out.splitlines():
        if not ln.strip():
            continue
        status, path = ln.split("\t", 1)
        files.append({"path": path, "status": status[0]})
    files.sort(key=lambda f: f["path"])  # Bitbucket lists diff files by path
    return files


def numstat(sha):
    out = git("show", "--numstat", "--no-renames", "--format=", sha)
    res = {}
    for ln in out.splitlines():
        if not ln.strip():
            continue
        a, d, p = ln.split("\t", 2)
        res[p] = (int(a) if a != "-" else 0, int(d) if d != "-" else 0)
    return res


def blob(rev, path):
    return git("show", f"{rev}:{path}", ok_fail=True)


def unified(parent, sha, paths, ctx=3):
    return git("diff", f"-U{ctx}", "--no-renames", parent, sha, "--", *paths)


def build_item(kind, sha, meta, snapshots):
    parent = sha + "^"
    files = files_of(sha)
    ns = numstat(sha)
    paths = [f["path"] for f in files]
    base, head = {}, {}
    for f in files:
        p = f["path"]
        if f["status"] != "A":
            base[p] = blob(parent, p)
        head[p] = None if f["status"] == "D" else blob(sha, p)
    item_id = f"{kind[0]}{meta['pr']}"
    snapshots[item_id] = {"base": base, "head": head}
    raw = git("log", "-1", "--format=%s%n%b", sha)
    subject, _, body = raw.partition("\n")
    rec = {
        "item_id": item_id,
        "kind": kind,
        "pr": meta["pr"],
        "sha": sha,
        "parent_sha": git("rev-parse", parent).strip(),
        "date": git("log", "-1", "--format=%cI", sha).strip(),
        "module": meta["module"],
        "original_subject": subject.strip(),
        "title": clean_title(subject),
        "description": clean_body(body),
        "files": [{**f, "added": ns.get(f["path"], (0, 0))[0], "deleted": ns.get(f["path"], (0, 0))[1]} for f in files],
        "lines_changed": sum(a + d for a, d in ns.values()),
        "diff": unified(parent, sha, paths),
    }
    return rec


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
    os.makedirs(OUT, exist_ok=True)
    head_sha = git("rev-parse", "trunk").strip()
    drill_set = {
        "source": "apache/kafka (Apache-2.0); fixes from Apache Jira KAFKA",
        "kafka_head": head_sha,
        "rule": "data-pipeline/library/RULE.md (frozen 2026-12-15)",
        "items": items,
        "batches": batches,
    }
    json.dump(drill_set, open(os.path.join(OUT, "drill_set.json"), "w"), indent=1, sort_keys=True)
    raw = json.dumps(snapshots, sort_keys=True).encode()
    b64 = base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()
    with open(os.path.join(OUT, "snapshots.b64.ts"), "w") as fh:
        fh.write("// Generated by data-pipeline/scripts/build_drill_library.py. Kafka files (Apache-2.0), gzip + base64.\n")
        fh.write(f"export const snapshots_b64 = '{b64}';\n")
    with open(os.path.join(OUT, "MANIFEST.txt"), "w") as fh:
        for iid in sorted(snapshots):
            for side in ("base", "head"):
                for p, txt in sorted(snapshots[iid][side].items()):
                    h = hashlib.sha256(txt.encode()).hexdigest() if txt is not None else "deleted"
                    fh.write(f"{iid}\t{side}\t{p}\t{h}\n")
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
    print(f"items={len(items)} batches={len(batches)} raw={len(raw)} b64={len(b64)}")


if __name__ == "__main__":
    main()
