"""Steps 1-5 of other_repos/PREREG.md for one repository: strict-SZZ bug-introducing commits B from Jira Bug fixes F.
Same logic as kafka_reviews/scripts/szz_select.py; only the substitutions PREREG lists differ.
Usage: python3 select_other.py <PROJECT> <bare-repo>   -> data/<project>/selected.jsonl, excluded.tsv, select_stats.json"""
import glob, json, os, re, subprocess, sys

PROJECT, REPO = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, "data", PROJECT.lower())
os.makedirs(OUT, exist_ok=True)
bugs = set()
for p in glob.glob(os.path.join(HERE, "data", f"jira_{PROJECT}_*.json")):
    bugs |= {i["key"] for i in json.load(open(p))["issues"]}
KEY = re.compile(rf"{PROJECT}-\d+")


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


def pr_number(subject, body):
    m = re.search(r"\(#(\d+)\)\s*$", subject)
    if m:
        return int(m.group(1))
    m = re.search(r"(?im)^\s*(?:this\s+)?closes\s+#(\d+)", body)
    return int(m.group(1)) if m else None


log = git("log", "--first-parent", "master", "--since=2023-01-01T00:00:00Z", "--until=2025-01-01T00:00:00Z",
          "--format=%H\t%cI\t%s")
rows = sorted((l.split("\t", 2) for l in log.splitlines() if l), key=lambda r: r[1])
seen_B = set()
stats = {"first_parent_commits": len(rows)}
sel = open(os.path.join(OUT, "selected.jsonl"), "w")
exc = open(os.path.join(OUT, "excluded.tsv"), "w")


def ex(F, why):
    stats[why] = stats.get(why, 0) + 1
    exc.write(f"{F}\t{why}\n")


for F, date, subj in rows:
    m = re.match(rf"\s*\[?({PROJECT}-\d+)\]?", subj)
    if not m:
        continue
    if len(set(KEY.findall(subj))) != 1:
        ex(F, "multi_key")
        continue
    if m.group(1) not in bugs:
        continue
    if "revert" in subj.lower():
        ex(F, "revert")
        continue
    stats["F_candidates"] = stats.get("F_candidates", 0) + 1
    diff = git("diff", "-U0", "--no-renames", F + "^", F)
    fixlines, path, oldno = [], None, 0
    for line in diff.splitlines():
        if line.startswith("--- "):
            p = line[4:]
            path = p[2:] if p.startswith("a/") else None
            continue
        if line.startswith("+++ "):
            continue
        h = re.match(r"@@ -(\d+)(?:,(\d+))? \+", line)
        if h:
            oldno = int(h.group(1))
            continue
        if line.startswith("-") and path:
            if is_src(path) and not trivial(line[1:]):
                fixlines.append((path, oldno, line[1:]))
            oldno += 1
    if not (1 <= len(fixlines) <= 30):
        ex(F, "fixlines_0" if not fixlines else "fixlines_gt30")
        continue
    blamed, ok = [], True
    for path, n, text in fixlines:
        b = git("blame", "-w", "--porcelain", "-L", f"{n},{n}", F + "^", "--", path)
        first = b.splitlines()[0].split() if b else None
        fn = re.search(r"^filename (.+)$", b, re.M)
        if not first:
            ok = False
            break
        blamed.append({"sha": first[0], "orig_line": int(first[1]), "path_in_B": fn.group(1) if fn else path,
                       "path_in_Fparent": path, "line_in_Fparent": n, "text": text})
    if not ok:
        ex(F, "blame_failed")
        continue
    shas = {x["sha"] for x in blamed}
    if len(shas) != 1:
        ex(F, "ambiguous_multi_B")
        continue
    B = shas.pop()
    head = git("show", "-s", "--format=%cI%x00%P%x00%s%x00%b", B).split("\x00")
    if len(head) < 4:
        ex(F, "B_unreadable")
        continue
    bdate, parents, bsubj, bbody = head[0].strip(), head[1], head[2], head[3]
    pr = pr_number(bsubj, bbody)
    if not pr:
        ex(F, "B_no_pr_number")
        continue
    if len(parents.split()) != 1 or "revert" in bsubj.lower():
        ex(F, "B_merge_or_revert")
        continue
    if bdate < "2019-01-01":
        ex(F, "B_before_2019")
        continue
    if B in seen_B:
        ex(F, "B_already_counted")
        continue
    seen_B.add(B)
    size = 0
    for l in git("show", "--numstat", "--format=", "--no-renames", B).splitlines():
        a, d, p = l.split("\t", 2)
        if a != "-" and is_src(p):
            size += int(a) + int(d)
    rec = {"F": F, "F_date": date, "F_subject": subj, "key": m.group(1), "B": B, "B_date": bdate,
           "B_subject": bsubj, "pr": pr, "B_src_lines": size, "primary": size <= 150, "broken": blamed}
    sel.write(json.dumps(rec) + "\n")
    sel.flush()
    stats["selected"] = stats.get("selected", 0) + 1
json.dump(stats, open(os.path.join(OUT, "select_stats.json"), "w"), indent=1)
print(PROJECT, stats)
