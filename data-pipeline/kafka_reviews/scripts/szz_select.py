"""Steps 1-5 of PREREG.md: select bug-introducing commits B from KAFKA Bug fix commits F (strict SZZ).
Usage: python3 szz_select.py <bare-repo> <jira-bug-json...>  -> writes data/selected.jsonl, data/excluded.tsv"""
import json, re, subprocess, sys, os
REPO = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
bugs = set()
for p in sys.argv[2:]:
    for i in json.load(open(p))["issues"]:
        bugs.add(i["key"])

def git(*a):
    return subprocess.run(["git", "--git-dir", REPO, *a], capture_output=True, text=True, errors="replace").stdout

def is_src(path):
    if not (path.endswith(".java") or path.endswith(".scala")):
        return False
    return not any(s in path for s in ("/test/", "/tests/", "test-common", "jmh-benchmarks", "/testFixtures/"))

def trivial(line):
    s = line.strip()
    if not s or re.fullmatch(r"[{}()\[\];,]*", s):
        return True
    return s.startswith(("import ", "//", "*", "/*"))

log = git("log", "--first-parent", "trunk", "--since=2023-01-01T00:00:00Z", "--until=2025-01-01T00:00:00Z",
          "--format=%H\t%cI\t%s")
rows = [l.split("\t", 2) for l in log.splitlines() if l]
rows.sort(key=lambda r: r[1])
seen_B = set()
sel = open(os.path.join(OUT, "selected.jsonl"), "w")
exc = open(os.path.join(OUT, "excluded.tsv"), "w")
stats = {}
def ex(F, why):
    stats[why] = stats.get(why, 0) + 1
    exc.write(f"{F}\t{why}\n")
for F, date, subj in rows:
    m = re.match(r"\s*(KAFKA-\d+)", subj)
    if not m:
        continue
    if len(set(re.findall(r"KAFKA-\d+", subj))) != 1:
        ex(F, "multi_key"); continue
    if m.group(1) not in bugs:
        continue
    if "revert" in subj.lower():
        ex(F, "revert"); continue
    stats["F_candidates"] = stats.get("F_candidates", 0) + 1
    diff = git("diff", "-U0", "--no-renames", F + "^", F)
    fixlines = []  # (path, old_lineno, text)
    path = None
    oldno = 0
    for line in diff.splitlines():
        if line.startswith("--- "):
            p = line[4:]
            path = p[2:] if p.startswith("a/") else None
            continue
        if line.startswith("+++ "):
            continue
        h = re.match(r"@@ -(\d+)(?:,(\d+))? \+", line)
        if h:
            oldno = int(h.group(1)); continue
        if line.startswith("-") and path:
            if is_src(path) and not trivial(line[1:]):
                fixlines.append((path, oldno, line[1:]))
            oldno += 1
    if not (1 <= len(fixlines) <= 30):
        ex(F, "fixlines_0" if not fixlines else "fixlines_gt30"); continue
    blamed = []
    ok = True
    for path, n, text in fixlines:
        b = git("blame", "-w", "--porcelain", "-L", f"{n},{n}", F + "^", "--", path)
        first = b.splitlines()[0].split() if b else None
        fn = re.search(r"^filename (.+)$", b, re.M)
        if not first:
            ok = False; break
        blamed.append({"sha": first[0], "orig_line": int(first[1]), "path_in_B": fn.group(1) if fn else path,
                       "path_in_Fparent": path, "line_in_Fparent": n, "text": text})
    if not ok:
        ex(F, "blame_failed"); continue
    shas = {x["sha"] for x in blamed}
    if len(shas) != 1:
        ex(F, "ambiguous_multi_B"); continue
    B = shas.pop()
    info = git("show", "-s", "--format=%cI\t%P\t%s", B).strip().split("\t", 2)
    bdate, parents, bsubj = info
    pr = re.search(r"\(#(\d+)\)\s*$", bsubj)
    if not pr:
        ex(F, "B_no_pr_number"); continue
    if len(parents.split()) != 1 or "revert" in bsubj.lower():
        ex(F, "B_merge_or_revert"); continue
    if bdate < "2019-01-01":
        ex(F, "B_before_2019"); continue
    if B in seen_B:
        ex(F, "B_already_counted"); continue
    seen_B.add(B)
    size = 0
    for l in git("show", "--numstat", "--format=", "--no-renames", B).splitlines():
        a, d, p = l.split("\t", 2)
        if a != "-" and is_src(p):
            size += int(a) + int(d)
    rec = {"F": F, "F_date": date, "F_subject": subj, "key": m.group(1), "B": B, "B_date": bdate,
           "B_subject": bsubj, "pr": int(pr.group(1)), "B_src_lines": size, "primary": size <= 150,
           "broken": blamed}
    sel.write(json.dumps(rec) + "\n"); sel.flush()
    stats["selected"] = stats.get("selected", 0) + 1
json.dump(stats, open(os.path.join(OUT, "select_stats.json"), "w"), indent=1)
print(stats)
