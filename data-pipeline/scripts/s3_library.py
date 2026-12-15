"""S3: build the drill library exactly as data-pipeline/library/RULE.md says.

Stage 1 (`python3 s3_library.py decoys`): automatic decoy filters 1-4 -> library/decoy_candidates.json + funnel.
Stage 2 (`python3 s3_library.py controls`): reads library/hand_check.json (hand check of the candidates, filter 5),
writes decoys.json, draws controls -> controls.json, funnel.json. Progress is saved as it goes
(library/controls_progress.jsonl, raw/blame_cache/).
"""
import datetime as dt, hashlib, json, os, random, re, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
DP = os.path.dirname(HERE)
RES = os.path.join(DP, "..", "..", "research", "decoy", "data")
REPO = os.path.join(DP, "raw", "kafka.git")
LIB = os.environ.get("S3_LIB", os.path.join(DP, "library"))  # S3_LIB=library/alt for the non-frozen variant
CACHE = os.path.join(DP, "raw", "blame_cache")
os.makedirs(CACHE, exist_ok=True)
SEED = 20261216
ERA_DAYS = 183


def git(*a, timeout=None):
    return subprocess.run(["git", "--git-dir", REPO, *a], capture_output=True, text=True, errors="replace",
                          timeout=timeout).stdout


def is_src(p):
    return (p.endswith(".java") or p.endswith(".scala")) and not any(
        s in p for s in ("/test/", "/tests/", "test-common", "jmh-benchmarks", "/testFixtures/"))


def trivial(line):
    s = line.strip()
    return not s or bool(re.fullmatch(r"[{}()\[\];,]*", s)) or s.startswith(("import ", "//", "*", "/*"))


def numstat(sha):
    src, per_mod, total = 0, {}, 0
    for l in git("show", "--numstat", "--format=", "--no-renames", sha).splitlines():
        a, d, p = l.split("\t", 2)
        if a == "-":
            continue
        total += int(a) + int(d)
        if is_src(p):
            src += int(a) + int(d)
            m = p.split("/")[0]
            per_mod[m] = per_mod.get(m, 0) + int(a) + int(d)
    return src, per_mod, total


def module_of(per_mod):
    return sorted(per_mod.items(), key=lambda kv: (-kv[1], kv[0]))[0][0] if per_mod else None


def files_of(sha):
    fs = [f for f in git("show", "-M", "--name-only", "--format=", sha).splitlines() if f]
    return len(fs), sum(1 for f in fs if is_src(f)), fs


def added_lines(sha, paths=None, renames=True):
    """{path: set(new-side line numbers of + lines)} from git diff -U0 sha^ sha."""
    args = ["diff", "-U0", "-M" if renames else "--no-renames", sha + "^", sha]
    if paths:
        args += ["--", *paths]
    out, path, new, res, texts = git(*args), None, 0, {}, {}
    for ln in out.splitlines():
        if ln.startswith("+++ "):
            path = ln[6:] if ln.startswith("+++ b/") else None
            continue
        if ln.startswith("--- "):
            continue
        h = re.match(r"@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@", ln)
        if h:
            new = int(h.group(1))
            continue
        if path and ln.startswith("+"):
            res.setdefault(path, set()).add(new)
            texts.setdefault(path, {})[new] = ln[1:]
            new += 1
    return res, texts


def date(s):
    return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))


def stage_decoys():
    sel = [json.loads(l) for l in open(os.path.join(RES, "selected.jsonl"))]
    scored = {json.loads(l)["B"]: json.loads(l) for l in open(os.path.join(RES, "scored.jsonl"))}
    funnel = {"selected (strict SZZ)": len(sel)}
    rows = [r for r in sel if r["B_src_lines"] <= 150]
    funnel["1 primary size <=150 src lines"] = len(rows)
    rows = [r for r in rows if scored[r["B"]].get("approved")]
    funnel["2 approved by a non-author"] = len(rows)
    keep, notadded = [], []
    for r in rows:
        paths = sorted({b["path_in_B"] for b in r["broken"]})
        add, _ = added_lines(r["B"], paths)
        bad = [(b["path_in_B"], b["orig_line"]) for b in r["broken"] if b["orig_line"] not in add.get(b["path_in_B"], ())]
        if bad:
            notadded.append({"B": r["B"], "pr": r["pr"], "key": r["key"], "not_added": bad,
                             "n_broken": len(r["broken"])})
        else:
            keep.append(r)
    funnel["3 every broken line is a + line of B"] = len(keep)
    cands = []
    for r in keep:
        fa, fs, flist = files_of(r["B"])
        src, per_mod, total = numstat(r["B"])
        cands.append({"B": r["B"], "pr": r["pr"], "subject": r["B_subject"], "B_date": r["B_date"],
                      "module": module_of(per_mod), "modules": per_mod, "files_all": fa, "files_src": fs,
                      "file_list": flist, "src_lines": src, "changed_lines_all": total, "F": r["F"],
                      "F_date": r["F_date"], "F_subject": r["F_subject"], "key": r["key"],
                      "days_B_to_F": (date(r["F_date"]) - date(r["B_date"])).days,
                      "broken": [{"path": b["path_in_B"], "line": b["orig_line"], "text": b["text"].strip()}
                                 for b in r["broken"]]})
    n_all = sum(1 for c in cands if c["files_all"] <= 5)
    basis = os.environ.get("S3_FORCE_BASIS") or ("all" if n_all >= 12 else "src")
    out = [c for c in cands if c["files_" + basis] <= 5]
    funnel[f"4 file count ({basis}) <=5"] = len(out)
    funnel["(for reference) file count (all) <=5"] = n_all
    funnel["(for reference) file count (src) <=5"] = sum(1 for c in cands if c["files_src"] <= 5)
    json.dump({"basis": basis, "candidates": out, "failed_added_check": notadded,
               "failed_file_count": [{"pr": c["pr"], "B": c["B"], "files_all": c["files_all"],
                                      "files_src": c["files_src"]} for c in cands if c not in out]},
              open(os.path.join(LIB, "decoy_candidates.json"), "w"), indent=1)
    json.dump(funnel, open(os.path.join(LIB, "funnel_decoys.json"), "w"), indent=1)
    print(json.dumps(funnel, indent=1))


def head_blame(path):
    """{sha: set(orig line numbers)} for `git blame -w HEAD -- path`; None if path absent at HEAD. Cached."""
    key = hashlib.sha1(path.encode()).hexdigest()
    cp = os.path.join(CACHE, key + ".json")
    if os.path.exists(cp):
        d = json.load(open(cp))
        return None if d is None else {k: set(v) for k, v in d.items()}
    out = subprocess.run(["git", "--git-dir", REPO, "blame", "-w", "--porcelain", "HEAD", "--", path],
                         capture_output=True, text=True, errors="replace")
    if out.returncode != 0:
        json.dump(None, open(cp, "w"))
        return None
    res = {}
    for ln in out.stdout.splitlines():
        m = re.match(r"^([0-9a-f]{40}) (\d+) (\d+)", ln)
        if m:
            res.setdefault(m.group(1), set()).add(int(m.group(2)))
    json.dump({k: sorted(v) for k, v in res.items()}, open(cp, "w"))
    return res


def blame_ok(sha):
    add, texts = added_lines(sha, renames=False)
    need = {p: {n for n in ns if not trivial(texts[p][n])} for p, ns in add.items() if is_src(p)}
    need = {p: ns for p, ns in need.items() if ns}
    if not need:
        return False, "no non-trivial added source line"
    for p, ns in need.items():
        b = head_blame(p)
        if b is None:
            return False, f"{p} absent at HEAD"
        missing = ns - b.get(sha, set())
        if missing:
            return False, f"{len(missing)}/{len(ns)} lines of {p.split('/')[-1]} no longer blame to C"
    return True, f"{sum(len(v) for v in need.values())} lines all blame to C"


def stage_controls():
    cand = json.load(open(os.path.join(LIB, "decoy_candidates.json")))
    basis = cand["basis"]
    hand = json.load(open(os.path.join(LIB, "hand_check.json")))
    if os.environ.get("S3_LIB"):  # variant: frozen hand calls plus the extra ones made for the variant
        hand = {**json.load(open(os.path.join(DP, "library", "hand_check.json"))), **hand}
    decoys = [c for c in cand["candidates"] if hand[str(c["pr"])]["pass"]]
    for d in decoys:
        d["hand_check"] = hand[str(d["pr"])]["note"]
    decoys.sort(key=lambda d: d["B_date"])
    json.dump([{k: v for k, v in d.items() if k != "modules"} for d in decoys],
              open(os.path.join(LIB, "decoys.json"), "w"), indent=1)

    # candidate commits
    sel_B = {json.loads(l)["B"] for l in open(os.path.join(RES, "selected.jsonl"))}
    log = git("log", "--first-parent", "trunk", "--since=2019-01-01T00:00:00Z", "--format=%x00%H\t%P\t%cI\t%s%n%b")
    commits, msgs = [], []
    for blk in log.split("\x00")[1:]:
        head, _, body = blk.partition("\n")
        sha, parents, cdate, subj = head.split("\t", 3)
        msgs.append((cdate, sha, subj + "\n" + body))
        m = re.search(r"\(#(\d+)\)\s*$", subj)
        if not m or len(parents.split()) != 1 or "revert" in subj.lower() or cdate < "2019-01-01":
            continue
        commits.append({"sha": sha, "date": cdate, "subject": subj, "pr": int(m.group(1))})
    msgs.sort()
    # one numstat pass for all candidates
    stat = {}
    out = git("log", "--first-parent", "trunk", "--since=2019-01-01T00:00:00Z", "--numstat", "--no-renames",
              "--format=%x00%H")
    for blk in out.split("\x00")[1:]:
        lines = blk.strip().splitlines()
        sha, src, per_mod = lines[0], 0, {}
        for l in lines[1:]:
            parts = l.split("\t", 2)
            if len(parts) != 3 or parts[0] == "-":
                continue
            if is_src(parts[2]):
                n = int(parts[0]) + int(parts[1])
                src += n
                m = parts[2].split("/")[0]
                per_mod[m] = per_mod.get(m, 0) + n
        stat[sha] = (src, per_mod)
    funnel = {"trunk (#NNNNN) single-parent non-revert commits since 2019": len(commits)}
    decoy_shas = {d["B"] for d in decoys}
    pool = [c for c in commits if c["sha"] not in sel_B and c["sha"] not in decoy_shas]
    funnel["not a B in selected.jsonl, not a decoy"] = len(pool)
    for c in pool:
        src, per_mod = stat.get(c["sha"], (0, {}))
        c["src_lines"], c["module"] = src, module_of(per_mod)

    def referenced_later(c):
        pat = re.compile(r"#%d\b" % c["pr"])
        for cdate, sha, msg in msgs:
            if cdate <= c["date"] or sha == c["sha"]:
                continue
            if pat.search(msg) or c["sha"][:10] in msg or c["subject"] in msg:
                return True
        return False

    rng = random.Random(SEED)
    used = set()
    prog = open(os.path.join(LIB, "controls_progress.jsonl"), "w")
    controls, per_decoy = [], {}
    t0 = time.time()
    stats = {"size/module/files candidates (sum over decoys)": 0, "blamed": 0, "blame_fail": 0, "referenced_later": 0}
    for d in decoys:
        s = d["src_lines"]
        band = [c for c in pool if c["module"] == d["module"] and 0.7 * s <= c["src_lines"] <= 1.3 * s]
        # file count only for the band (cheap enough)
        for c in band:
            if "files_all" not in c:
                c["files_all"], c["files_src"], _ = files_of(c["sha"])
        band = [c for c in band if abs(c["files_" + basis] - d["files_" + basis]) <= 1]
        stats["size/module/files candidates (sum over decoys)"] += len(band)
        band.sort(key=lambda c: c["sha"])
        rng.shuffle(band)
        era = [c for c in band if abs((date(c["date"]) - date(d["B_date"])).days) <= ERA_DAYS]
        rest = [c for c in band if c not in era]
        got = []
        tried = 0
        for c in era + rest:
            if len(got) == 2:
                break
            if c["sha"] in used:
                continue
            if referenced_later(c):
                stats["referenced_later"] += 1
                continue
            tried += 1
            ok, why = blame_ok(c["sha"])
            stats["blamed"] += 1
            prog.write(json.dumps({"decoy": d["pr"], "sha": c["sha"], "ok": ok, "why": why}) + "\n"); prog.flush()
            if not ok:
                stats["blame_fail"] += 1
                continue
            used.add(c["sha"])
            days = (date(c["date"]) - date(d["B_date"])).days
            rec = {"sha": c["sha"], "pr": c["pr"], "subject": c["subject"], "date": c["date"], "module": c["module"],
                   "files_all": c["files_all"], "files_src": c["files_src"], "src_lines": c["src_lines"],
                   "pairs_with_decoy_pr": d["pr"], "pairs_with_decoy_sha": d["B"],
                   "era_matched": abs(days) <= ERA_DAYS, "days_from_decoy_B": days, "blame": why}
            got.append(rec)
        per_decoy[d["pr"]] = {"band": len(band), "era_band": len(era), "blamed": tried, "got": len(got)}
        controls += got
        json.dump(controls, open(os.path.join(LIB, "controls.json"), "w"), indent=1)
        print(f"decoy #{d['pr']} {d['module']} s={s} band={len(band)} era={len(era)} tried={tried} got={len(got)} "
              f"t={time.time() - t0:.0f}s", flush=True)
    funnel.update(stats)
    funnel["controls drawn"] = len(controls)
    funnel["era-matched (within 183 days)"] = sum(c["era_matched"] for c in controls)
    funnel["per decoy"] = per_decoy
    json.dump(funnel, open(os.path.join(LIB, "funnel_controls.json"), "w"), indent=1)
    print(json.dumps(funnel, indent=1))


if __name__ == "__main__":
    {"decoys": stage_decoys, "controls": stage_controls}[sys.argv[1]]()
