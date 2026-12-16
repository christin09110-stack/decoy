"""Outcome step of PREREG.md: score each selected B's GitHub PR. Usage: python3 score_reviews.py
Reads data/selected.jsonl, caches GitHub API responses in data/gh/, writes data/scored.jsonl."""
import json, os, subprocess
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
os.makedirs(os.path.join(D, "gh"), exist_ok=True)
WIN = 3

def gh(path):
    cache = os.path.join(D, "gh", path.replace("/", "_") + ".json")
    if os.path.exists(cache):
        return json.load(open(cache))
    args = ["gh", "api", path + ("?per_page=100" if not path.split("/")[-1].isdigit() else "")]
    if not path.split("/")[-1].isdigit():
        args.insert(2, "--paginate")
    out = subprocess.run(args, capture_output=True, text=True)
    if out.returncode != 0:
        return None
    dec, i, pages, txt = json.JSONDecoder(), 0, [], out.stdout.strip()
    while i < len(txt):
        obj, j = dec.raw_decode(txt, i)
        pages.append(obj)
        i = j
        while i < len(txt) and txt[i].isspace():
            i += 1
    data = [x for pg in pages for x in pg] if pages and isinstance(pages[0], list) else pages[0]
    json.dump(data, open(cache, "w"))
    return data

out = open(os.path.join(D, "scored.jsonl"), "w")
for line in open(os.path.join(D, "selected.jsonl")):
    r = json.loads(line)
    n = r["pr"]
    pr = gh(f"repos/apache/kafka/pulls/{n}")
    if not pr or "user" not in pr:
        r["status"] = "pr_fetch_failed"; out.write(json.dumps(r) + "\n"); continue
    author = pr["user"]["login"]
    reviews = gh(f"repos/apache/kafka/pulls/{n}/reviews") or []
    comments = gh(f"repos/apache/kafka/pulls/{n}/comments") or []
    approvers = sorted({v["user"]["login"] for v in reviews if v.get("state") == "APPROVED" and v.get("user") and v["user"]["login"] != author})
    nonauthor = [c for c in comments if c.get("user") and c["user"]["login"] != author]
    # threads: replies inherit the root comment's anchor
    byid = {c["id"]: c for c in comments}
    broken_paths = {b["path_in_B"] for b in r["broken"]} | {b["path_in_Fparent"] for b in r["broken"]}
    hits = []
    for c in nonauthor:
        root = byid.get(c.get("in_reply_to_id"), c)
        end = root.get("line") or root.get("original_line")
        start = root.get("start_line") or root.get("original_start_line") or end
        if end is None:
            continue
        for b in r["broken"]:
            if root["path"] in (b["path_in_B"], b["path_in_Fparent"]) and start - WIN <= b["orig_line"] <= end + WIN:
                hits.append({"id": c["id"], "user": c["user"]["login"], "path": root["path"], "span": [start, end],
                             "broken_line": b["orig_line"], "body": c["body"][:400], "diff_hunk_tail": root.get("diff_hunk", "")[-300:]})
                break
    r.update({"status": "ok", "author": author, "approvers": approvers, "approved": bool(approvers),
              "n_inline_nonauthor": len(nonauthor),
              "n_inline_nonauthor_in_broken_files": sum(1 for c in nonauthor if byid.get(c.get("in_reply_to_id"), c)["path"] in broken_paths),
              "hits": hits, "hit": bool(hits)})
    out.write(json.dumps(r) + "\n"); out.flush()
print("done")
