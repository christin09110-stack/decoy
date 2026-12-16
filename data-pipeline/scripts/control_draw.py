"""Control draw (data-pipeline/library/RULE.md "Controls"), shared by s3_library.py (Kafka) and repo_library.py."""
import hashlib, json, os, random, re, subprocess

from decoy_rule import ERA_DAYS, KAFKA, SEED, date, module_of

# ---- Step 3: controls (RULE.md "Controls") ----

class HeadBlame:
    """{sha: set(orig line numbers)} for `git blame -w HEAD -- path`, cached per path on disk."""

    def __init__(self, repo, cache_dir, rev="HEAD"):
        self.repo, self.cache, self.rev = repo, cache_dir, rev
        os.makedirs(cache_dir, exist_ok=True)

    def __call__(self, path):
        key = hashlib.sha1(path.encode()).hexdigest()
        cp = os.path.join(self.cache, key + ".json")
        if os.path.exists(cp):
            d = json.load(open(cp))
            return None if d is None else {k: set(v) for k, v in d.items()}
        out = subprocess.run(["git", "--git-dir", self.repo.dir, "blame", "-w", "--porcelain", self.rev, "--", path],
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


def blame_ok(repo, head_blame, sha):
    """Control check 4: every non-trivial added source line of C still blames to C at HEAD."""
    add, texts = repo.added_lines(sha, renames=False)
    need = {p: {n for n in ns if not repo.trivial(texts[p][n], p)} for p, ns in add.items() if repo.is_src(p)}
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


def control_candidates(repo):
    """First-parent single-parent non-revert commits (with a PR number if the profile needs one), and every
    first-parent commit message (for the 'referenced later' check)."""
    p = repo.p
    since = ["--since=" + p.b_since + "T00:00:00Z"] if p.b_since else []
    log = repo.git("log", "--first-parent", p.branch, *since, "--format=%x00%H\t%P\t%cI\t%s%n%b")
    commits, msgs = [], []
    for blk in log.split("\x00")[1:]:
        head, _, body = blk.partition("\n")
        sha, parents, cdate, subj = head.split("\t", 3)
        msgs.append((cdate, sha, subj + "\n" + body))
        pr = repo.pr_number(subj, body)
        if (p.pr_required and not pr) or len(parents.split()) != 1 or "revert" in subj.lower() \
                or (p.b_since and cdate < p.b_since):
            continue
        commits.append({"sha": sha, "date": cdate, "subject": subj, "pr": pr})
    msgs.sort()
    stat = {}
    out = repo.git("log", "--first-parent", p.branch, *since, "--numstat", "--no-renames", "--format=%x00%H")
    for blk in out.split("\x00")[1:]:
        lines = blk.strip().splitlines()
        sha, src, per_mod = lines[0], 0, {}
        for l in lines[1:]:
            parts = l.split("\t", 2)
            if len(parts) != 3 or parts[0] == "-":
                continue
            if repo.is_src(parts[2]):
                n = int(parts[0]) + int(parts[1])
                src += n
                m = parts[2].split("/")[0]
                per_mod[m] = per_mod.get(m, 0) + n
        stat[sha] = (src, per_mod)
    return commits, msgs, stat


def draw_controls(repo, decoys, sel_B, basis, head_blame, progress=None, log=print):
    """RULE.md control draw (seed 20261216). decoys must be sorted by B date. Returns (controls, funnel)."""
    commits, msgs, stat = control_candidates(repo)
    label = "trunk (#NNNNN) single-parent non-revert commits since 2019" if repo.p.name == KAFKA.name \
        else "first-parent single-parent non-revert commits" + (" with a PR number" if repo.p.pr_required else "") \
        + (f" since {repo.p.b_since}" if repo.p.b_since else "")
    funnel = {label: len(commits)}
    decoy_shas = {d["B"] for d in decoys}
    pool = [c for c in commits if c["sha"] not in sel_B and c["sha"] not in decoy_shas]
    funnel["not a B in selected.jsonl, not a decoy"] = len(pool)
    for c in pool:
        src, per_mod = stat.get(c["sha"], (0, {}))
        c["src_lines"], c["module"] = src, module_of(per_mod)

    def referenced_later(c):
        pat = re.compile(r"#%d\b" % c["pr"]) if c["pr"] else None
        for cdate, sha, msg in msgs:
            if cdate <= c["date"] or sha == c["sha"]:
                continue
            if (pat and pat.search(msg)) or c["sha"][:10] in msg or c["subject"] in msg:
                return True
        return False

    rng = random.Random(SEED)
    used, controls, per_decoy = set(), [], {}
    stats = {"size/module/files candidates (sum over decoys)": 0, "blamed": 0, "blame_fail": 0, "referenced_later": 0}
    for d in decoys:
        s = d["src_lines"]
        band = [c for c in pool if c["module"] == d["module"] and 0.7 * s <= c["src_lines"] <= 1.3 * s]
        for c in band:
            if "files_all" not in c:
                c["files_all"], c["files_src"], _ = repo.files_of(c["sha"])
        band = [c for c in band if abs(c["files_" + basis] - d["files_" + basis]) <= 1]
        stats["size/module/files candidates (sum over decoys)"] += len(band)
        band.sort(key=lambda c: c["sha"])
        rng.shuffle(band)
        era = [c for c in band if abs((date(c["date"]) - date(d["B_date"])).days) <= ERA_DAYS]
        rest = [c for c in band if c not in era]
        got, tried = [], 0
        for c in era + rest:
            if len(got) == 2:
                break
            if c["sha"] in used:
                continue
            if referenced_later(c):
                stats["referenced_later"] += 1
                continue
            tried += 1
            ok, why = blame_ok(repo, head_blame, c["sha"])
            stats["blamed"] += 1
            if progress:
                progress.write(json.dumps({"decoy": d["pr"], "sha": c["sha"], "ok": ok, "why": why}) + "\n")
                progress.flush()
            if not ok:
                stats["blame_fail"] += 1
                continue
            used.add(c["sha"])
            days = (date(c["date"]) - date(d["B_date"])).days
            got.append({"sha": c["sha"], "pr": c["pr"], "subject": c["subject"], "date": c["date"],
                        "module": c["module"], "files_all": c["files_all"], "files_src": c["files_src"],
                        "src_lines": c["src_lines"], "pairs_with_decoy_pr": d["pr"], "pairs_with_decoy_sha": d["B"],
                        "era_matched": abs(days) <= ERA_DAYS, "days_from_decoy_B": days, "blame": why})
        per_decoy[d["pr"] if repo.p.name == KAFKA.name else d["B"][:10]] = {"band": len(band), "era_band": len(era),
                                                                  "blamed": tried, "got": len(got)}
        controls += got
        log(f"decoy {d['pr'] or d['B'][:10]} {d['module']} s={s} band={len(band)} era={len(era)} tried={tried} "
            f"got={len(got)}")
    funnel.update(stats)
    funnel["controls drawn"] = len(controls)
    funnel["era-matched (within 183 days)"] = sum(c["era_matched"] for c in controls)
    funnel["per decoy"] = per_decoy
    return controls, funnel
