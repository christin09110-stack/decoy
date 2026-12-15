"""S4 hand-check helper: re-anchor every relevant review comment onto B's final file.

For each PREREG hand-check item (every automatic hit row + the 10 seeded misses), and for every non-author inline
comment thread root in a file that holds a broken line, this finds where the commented line(s) actually sit in the
file as B committed it, by matching the diff_hunk text (not the revision's line numbers) against `B:path`.

Output: data-pipeline/handcheck/anchors.jsonl (one row per item, all comments with their re-anchored positions) and
a readable dump in data-pipeline/handcheck/anchors.md for the person doing the hand-check.
The automatic call is not changed here; the hand call is written in HANDCHECK.md by a person reading this dump.

Usage: python3 s4_anchor.py   (reads research/decoy/data, caches GitHub file contents in data-pipeline/raw/gh)
"""
import difflib, json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
DP = os.path.dirname(HERE)
RES = os.path.join(DP, "..", "..", "research", "decoy", "data")
RAW = os.path.join(DP, "raw")
REPO = os.path.join(RAW, "kafka.git")
WIN = 3
SEEDED_MISSES = [13078, 12366, 15328, 13927, 16217, 15443, 10921, 13592, 14746, 17344]  # research/decoy/data/handcheck.md


def gh_cached(name, args):
    path = os.path.join(RAW, "gh", name)
    if os.path.exists(path):
        return open(path, encoding="utf-8", errors="replace").read()
    out = subprocess.run(["gh", "api", *args], capture_output=True, text=True, errors="replace")
    if out.returncode != 0:
        return None
    open(path, "w", encoding="utf-8").write(out.stdout)
    return out.stdout


def file_at(sha, path):
    if os.path.exists(os.path.join(REPO, "HEAD")):
        out = subprocess.run(["git", "--git-dir", REPO, "show", f"{sha}:{path}"], capture_output=True, text=True,
                             errors="replace")
        if out.returncode == 0:
            return out.stdout.split("\n")
    txt = gh_cached(f"file_{sha[:12]}_{path.replace('/', '_')}",
                    ["-H", "Accept: application/vnd.github.raw", f"repos/apache/kafka/contents/{path}?ref={sha}"])
    return txt.split("\n") if txt is not None else None


def load(name):
    p = os.path.join(RES, "gh", name)
    return json.load(open(p)) if os.path.exists(p) else None


def hunk_lines(hunk):
    """Return list of (prefix, text, old_no, new_no) for the diff hunk; the last entry is the commented line."""
    res, old, new = [], None, None
    for ln in hunk.split("\n"):
        m = re.match(r"@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@", ln)
        if m:
            old, new = int(m.group(1)), int(m.group(2))
            continue
        if old is None or ln.startswith("\\"):
            continue
        p, t = (ln[:1] or " "), ln[1:]
        if p == "+":
            res.append(("+", t, None, new)); new += 1
        elif p == "-":
            res.append(("-", t, old, None)); old += 1
        else:
            res.append((" ", t, old, new)); old += 1; new += 1
    return res


def find_block(lines_b, block, hint):
    """Find `block` (list of texts) as consecutive lines in B's file (whitespace-insensitive); return 1-based line no
    of the block's last line, choosing the occurrence nearest `hint`. None if absent."""
    norm = [re.sub(r"\s+", "", x) for x in lines_b]
    blk = [re.sub(r"\s+", "", x) for x in block]
    hits = []
    for i in range(len(norm) - len(blk) + 1):
        if norm[i:i + len(blk)] == blk:
            hits.append(i + len(blk))
    if not hits:
        return None, 0
    hits.sort(key=lambda h: abs(h - (hint or h)))
    return hits[0], len(hits)


def anchor(c, lines_b):
    """Re-anchor one thread-root comment to a (start,end) span in B's file. Returns dict."""
    h = hunk_lines(c.get("diff_hunk") or "")
    if not h or c.get("subject_type") == "file":
        return {"method": "file-level/no hunk", "span_B": None}
    end_rec = h[-1]
    hint = c.get("line") or c.get("original_line")
    nspan = 1
    if c.get("original_start_line") or c.get("start_line"):
        s = c.get("start_line") or c.get("original_start_line")
        e = c.get("line") or c.get("original_line")
        if s and e and e >= s:
            nspan = e - s + 1
    side = c.get("side") or c.get("original_side") or "RIGHT"
    # new-side context of the hunk up to the commented line (deleted lines are not in B)
    right = [x for x in h if x[0] != "-"]
    if end_rec[0] == "-":
        # comment on a removed line: place it where it sat in the diff, just after the preceding new-side line
        for k in (4, 3, 2, 1):
            blk = [x[1] for x in right[-k:]] if right else []
            if blk and any(t.strip() for t in blk):
                pos, n = find_block(lines_b, blk, hint)
                if pos:
                    return {"method": f"LEFT(removed line) placed after {k} ctx lines", "span_B": [pos, pos + 1],
                            "n_matches": n, "side": side, "text": end_rec[1].strip()}
        return {"method": "LEFT, context not found in B", "span_B": None, "side": side, "text": end_rec[1].strip()}
    # Where the hunk's preceding new-side lines sit in B (the spot the commented line occupied).
    pre = right[:-1]
    pos_ctx = None
    for k in (4, 3, 2, 1):
        blk = [x[1] for x in pre[-k:]]
        if not blk or sum(1 for t in blk if len(t.strip()) > 3) < min(k, 2):
            continue
        pos, n = find_block(lines_b, blk, (hint or 1) - 1)
        if pos:
            pos_ctx = (pos + 1, k, n)
            break
    ref = pos_ctx[0] if pos_ctx else hint
    for k in (5, 4, 3, 2, 1):
        blk = [x[1] for x in right[-k:]]
        if not any(t.strip() for t in blk):
            continue
        pos, n = find_block(lines_b, blk, ref)
        if pos and pos_ctx and k <= 3 and abs(pos - pos_ctx[0]) > 8:
            continue  # short block matched elsewhere in the file; the commented line was edited, use ctx below
        if pos:
            return {"method": f"text match ({k} lines" + (f", {n} occurrences, nearest" if n > 1 else "") + ")",
                    "span_B": [pos - nspan + 1, pos], "n_matches": n, "side": side, "text": end_rec[1].strip()}
    # The commented line itself is gone from B (usually edited in answer to the review). Place it by the hunk lines
    # just before it (exact), then refine with the most similar line in B near that spot (difflib ratio >= 0.6).
    tgt = re.sub(r"\s+", " ", end_rec[1].strip())
    best = None
    for i, x in enumerate(lines_b, 1):
        if pos_ctx and abs(i - pos_ctx[0]) > 6:
            continue
        if not pos_ctx and hint and abs(i - hint) > 40:
            continue
        r = difflib.SequenceMatcher(None, tgt, re.sub(r"\s+", " ", x.strip())).ratio()
        if r >= 0.6 and (best is None or r > best[1] + 1e-9 or (abs(r - best[1]) < 1e-9 and
                         abs(i - (pos_ctx[0] if pos_ctx else hint or i)) < abs(best[0] - (pos_ctx[0] if pos_ctx else hint or i)))):
            best = (i, r)
    if best:
        return {"method": f"line edited later; fuzzy match r={best[1]:.2f}" + (f", ctx({pos_ctx[1]} lines)->{pos_ctx[0]}" if pos_ctx else ", no ctx"),
                "span_B": [best[0] - nspan + 1, best[0]], "side": side, "text": end_rec[1].strip(),
                "B_text": lines_b[best[0] - 1].strip()}
    if pos_ctx:
        return {"method": f"line gone from B; placed after {pos_ctx[1]} preceding hunk lines",
                "span_B": [pos_ctx[0] - nspan + 1, pos_ctx[0]], "side": side, "text": end_rec[1].strip()}
    return {"method": "commented line and its context not present in B", "span_B": None, "side": side,
            "text": end_rec[1].strip()}


def main():
    rows = [json.loads(l) for l in open(os.path.join(RES, "scored.jsonl"))]
    # PREREG items (every automatic hit + the 10 seeded misses) first, then every other row as an extra check
    prereg = [r for r in rows if r.get("hit")] + [r for r in rows if r["pr"] in SEEDED_MISSES]
    items = prereg + [r for r in rows if r not in prereg]
    out = open(os.path.join(DP, "handcheck", "anchors.jsonl"), "w")
    md = open(os.path.join(DP, "handcheck", "anchors.md"), "w")
    for r in items:
        n = r["pr"]
        pr = load(f"repos_apache_kafka_pulls_{n}.json")
        com = load(f"repos_apache_kafka_pulls_{n}_comments.json") or []
        author = pr["user"]["login"]
        byid = {c["id"]: c for c in com}
        paths = {b["path_in_B"] for b in r["broken"]} | {b["path_in_Fparent"] for b in r["broken"]}
        files = {}
        for b in r["broken"]:
            if b["path_in_B"] not in files:
                files[b["path_in_B"]] = file_at(r["B"], b["path_in_B"])
        roots = {}
        for c in com:
            if not c.get("user") or c["user"]["login"] == author:
                continue
            root = byid.get(c.get("in_reply_to_id"), c)
            if root["path"] not in paths:
                continue
            roots.setdefault(root["id"], {"root": root, "nonauthor": []})["nonauthor"].append(c)
        res = []
        any_hit = False
        for rid, t in roots.items():
            root = t["root"]
            bpath = next((b["path_in_B"] for b in r["broken"] if root["path"] in (b["path_in_B"], b["path_in_Fparent"])),
                         root["path"])
            lb = files.get(bpath)
            a = anchor(root, lb) if lb else {"method": "B file unavailable", "span_B": None}
            near = None
            if a["span_B"]:
                ds = [max(0, a["span_B"][0] - b["orig_line"], b["orig_line"] - a["span_B"][1])
                      for b in r["broken"] if b["path_in_B"] == bpath]
                near = min(ds) if ds else None
            a_hit = near is not None and near <= WIN
            any_hit |= a_hit
            res.append({"root_id": rid, "path": root["path"], "line": root.get("line"),
                        "original_line": root.get("original_line"), "start_line": root.get("start_line"),
                        "original_start_line": root.get("original_start_line"), "side": root.get("side"),
                        "outdated_rev": root.get("original_commit_id") != pr["head"]["sha"],
                        "users": sorted({c["user"]["login"] for c in t["nonauthor"]}),
                        "auto_hit": any(h["id"] in {c["id"] for c in t["nonauthor"]} for h in r["hits"]),
                        **a, "dist_to_broken_in_B": near, "reanchored_hit": a_hit,
                        "bodies": [c["body"][:300] for c in t["nonauthor"]][:3],
                        "hunk_tail": "\n".join((root.get("diff_hunk") or "").split("\n")[-4:])})
        rec = {"pr": n, "key": r["key"], "B": r["B"], "F": r["F"], "F_subject": r["F_subject"],
               "primary": r["primary"], "approved": r.get("approved"), "auto_hit": r["hit"],
               "prereg_item": "hit" if r.get("hit") else ("seeded_miss" if r["pr"] in SEEDED_MISSES else "extra"),
               "reanchored_hit": any_hit, "broken": [(b["path_in_B"], b["orig_line"], b["text"]) for b in r["broken"]],
               "comments": res}
        out.write(json.dumps(rec) + "\n"); out.flush()
        md.write(f"\n## PR #{n} {r['key']} primary={r['primary']} approved={r.get('approved')} auto={r['hit']} "
                 f"reanchored={any_hit} item={'hit' if r.get('hit') else ('seeded_miss' if r['pr'] in SEEDED_MISSES else 'extra')}\nF: {r['F_subject']}\n")
        for b in r["broken"]:
            md.write(f"  broken {b['path_in_B'].split('/')[-1]}:{b['orig_line']}  {b['text'].strip()[:110]}\n")
        for x in sorted(res, key=lambda x: (x["dist_to_broken_in_B"] is None, x["dist_to_broken_in_B"] or 0)):
            if x["dist_to_broken_in_B"] is not None and x["dist_to_broken_in_B"] > 15 and not x["auto_hit"]:
                continue
            md.write(f"  - [{'AUTO' if x['auto_hit'] else '    '}|{'RE' if x['reanchored_hit'] else '  '}] "
                     f"{x['path'].split('/')[-1]} line={x['line']} orig={x['original_line']} side={x['side']} "
                     f"outdated={x['outdated_rev']} -> B{x['span_B']} dist={x['dist_to_broken_in_B']} "
                     f"({x['method']}) by {','.join(x['users'])}\n      on: {x.get('text','')[:110]!r}\n"
                     + (f"      B has: {x['B_text'][:110]!r}\n" if x.get('B_text') else "") +
                     f"      says: {x['bodies'][0][:220]!r}\n")
        md.flush()
    print("items", len(items))


if __name__ == "__main__":
    main()
