"""The drill-library rule, written once.

Steps 1-5 of data-pipeline/kafka_reviews/PREREG.md (strict SZZ) and data-pipeline/library/RULE.md (decoy filters,
control draw), plus the drill-set writer. Kafka's own scripts (kafka_reviews/scripts/szz_select.py,
scripts/s3_library.py, scripts/build_drill_library.py) and `pnpm decoy-library` (scripts/repo_library.py) all call
these functions, so a team's library is built by the same code that built Kafka's. The control draw is in
control_draw.py and the drill-set writer in drill_writer.py.

A `Profile` holds everything that differs between repositories (source extensions, test paths, the fix-commit
pattern, whether B must be a pull request). `KAFKA` is the frozen Kafka profile; `team_profile()` builds one for any
repository.
"""
import datetime as dt, json, os, re, subprocess, sys
from dataclasses import dataclass, field

SEED = 20261216
ERA_DAYS = 183
MAX_B_SRC_LINES = 150
MAX_FILES = 5
MIN_FOR_ALL_BASIS = 12
FIX_LINES = (1, 30)

KAFKA_TEST_MARKERS = ("/test/", "/tests/", "test-common", "jmh-benchmarks", "/testFixtures/")
TEAM_TEST_MARKERS = KAFKA_TEST_MARKERS + ("/__tests__/", "/__mocks__/", "/spec/", "/testing/", "/fixtures/",
                                          ".test.", ".spec.", "_test.go", "/test_", "_test.py", "/e2e/",
                                          "/benchmarks/", "/examples/", "/docs/")
# Extra "trivial" prefixes for languages whose comments or imports don't start like Java's.
TRIVIAL_EXTRA = {".py": ("#", "from "), ".rb": ("#", "require "), ".sh": ("#",), ".go": ('"',),
                 ".ts": ("export * from",), ".tsx": ("export * from",), ".js": ("export * from",)}

# Default fix pattern: an issue key with fix/bug wording around it, or "fix #123" / "fixes #123" / "fixed #123".
# The first non-empty group is the key.
DEFAULT_FIX_PATTERN = (r"(?i:\b(?:fix(?:es|ed|ing)?|bug(?:fix)?|hotfix)\b)[^\n]*?\b([A-Z][A-Z0-9]+-\d+)\b"
                       r"|\b([A-Z][A-Z0-9]+-\d+)\b[^\n]*?(?i:\b(?:fix(?:es|ed|ing)?|bug(?:fix)?|hotfix)\b)"
                       r"|(?i:\bfix(?:es|ed)?)\s+(#\d+)\b")
DEFAULT_KEY_RE = r"\b[A-Z][A-Z0-9]+-\d+\b|#\d+\b"


@dataclass
class Profile:
    name: str
    branch: str = "HEAD"
    src_ext: tuple = (".java", ".scala")
    test_markers: tuple = KAFKA_TEST_MARKERS
    markers_from_root: bool = False   # match markers against "/" + path, so a top-level "test/" counts too
    fix_pattern: str = DEFAULT_FIX_PATTERN
    key_re: str = DEFAULT_KEY_RE      # every key in a subject; more than one distinct key excludes F
    bug_keys: set = None              # optional: only keys in this set count as bugs (e.g. a Jira export)
    since: str = None                 # fix commits F: committer date window
    until: str = None
    b_since: str = None               # B (and controls) dated on or after this
    pr_required: bool = False         # B and controls must carry a pull request number
    pr_subject_only: bool = False     # Kafka: the PR number is only ever "(#N)" at the end of the subject
    title_key_re: str = r"\[?\b[A-Z][A-Z0-9]+-\d+\b\]?"
    extra: dict = field(default_factory=dict)


KAFKA = Profile(
    name="apache/kafka", branch="trunk", fix_pattern=r"^\s*(KAFKA-\d+)", key_re=r"KAFKA-\d+",
    since="2023-01-01T00:00:00Z", until="2025-01-01T00:00:00Z", b_since="2019-01-01", pr_required=True,
    pr_subject_only=True, title_key_re=r"\b(?:KAFKA|kafka|Kafka)-\d+\b")


def team_profile(name, src_ext=None, fix_pattern=None, since=None, until=None, b_since=None, bug_keys=None,
                 pr_required=False, branch="HEAD"):
    return Profile(name=name, branch=branch, src_ext=tuple(src_ext or (".java", ".scala")),
                   test_markers=TEAM_TEST_MARKERS, markers_from_root=True,
                   fix_pattern=fix_pattern or DEFAULT_FIX_PATTERN, since=since, until=until, b_since=b_since,
                   bug_keys=bug_keys, pr_required=pr_required)


class Repo:
    """A git repository read with plain `git --git-dir`. strict=True: fail loudly on any error or non-UTF-8 byte."""

    def __init__(self, git_dir, profile, strict=False):
        self.dir, self.p, self.strict = git_dir, profile, strict

    def git(self, *a, timeout=None):
        return subprocess.run(["git", "--git-dir", self.dir, *a], capture_output=True, text=True, errors="replace",
                              timeout=timeout).stdout

    def git_strict(self, *args, ok_fail=False):
        r = subprocess.run(["git", "--git-dir", self.dir, *args], capture_output=True)
        if r.returncode != 0:
            if ok_fail:
                return None
            sys.exit(f"git {' '.join(args)} failed: {r.stderr.decode()[:400]}")
        return r.stdout.decode("utf-8", errors="strict" if self.strict else "replace")

    # ---- shared definitions (RULE.md "Shared definitions") ----
    def is_src(self, path):
        if not path.endswith(self.p.src_ext):
            return False
        s = "/" + path if self.p.markers_from_root else path
        return not any(m in s for m in self.p.test_markers)

    def trivial(self, line, path=None):
        if trivial(line):
            return True
        extra = TRIVIAL_EXTRA.get(os.path.splitext(path)[1]) if path and self.p.markers_from_root else None
        return bool(extra) and line.strip().startswith(extra)

    def numstat(self, sha):
        src, per_mod, total = 0, {}, 0
        for l in self.git("show", "--numstat", "--format=", "--no-renames", sha).splitlines():
            a, d, p = l.split("\t", 2)
            if a == "-":
                continue
            total += int(a) + int(d)
            if self.is_src(p):
                src += int(a) + int(d)
                m = p.split("/")[0]
                per_mod[m] = per_mod.get(m, 0) + int(a) + int(d)
        return src, per_mod, total

    def files_of(self, sha):
        fs = [f for f in self.git("show", "-M", "--name-only", "--format=", sha).splitlines() if f]
        return len(fs), sum(1 for f in fs if self.is_src(f)), fs

    def added_lines(self, sha, paths=None, renames=True):
        """{path: set(new-side line numbers of + lines)}, {path: {n: text}} from git diff -U0 sha^ sha."""
        args = ["diff", "-U0", "-M" if renames else "--no-renames", sha + "^", sha]
        if paths:
            args += ["--", *paths]
        return parse_added(self.git(*args))

    def pr_number(self, subject, body=""):
        m = re.search(r"\(#(\d+)\)\s*$", subject)
        if m:
            return int(m.group(1))
        if self.p.pr_subject_only:
            return None
        m = re.search(r"(?im)^\s*(?:this\s+)?(?:closes|close|closed)\s+#(\d+)", body or "")
        return int(m.group(1)) if m else None


def trivial(line):
    s = line.strip()
    return not s or bool(re.fullmatch(r"[{}()\[\];,]*", s)) or s.startswith(("import ", "//", "*", "/*"))


def module_of(per_mod):
    return sorted(per_mod.items(), key=lambda kv: (-kv[1], kv[0]))[0][0] if per_mod else None


def parse_added(diff):
    path, new, res, texts = None, 0, {}, {}
    for ln in diff.splitlines():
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


def parse_fix_lines(diff, is_src, is_trivial):
    """PREREG step 2: (path, old line number, text) for every non-trivial - line in a non-test source file."""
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
            if is_src(path) and not is_trivial(line[1:], path):
                fixlines.append((path, oldno, line[1:]))
            oldno += 1
    return fixlines


def date(s):
    return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))


def fix_key(profile, subject):
    """The issue key a fix subject names, or None. More than one distinct key: ("multi", None)."""
    m = re.search(profile.fix_pattern, subject)
    if not m:
        return None, None
    key = next((g for g in m.groups() if g), m.group(0)) if m.groups() else m.group(0)
    # a squash-merge suffix "(#123)" is the change's own pull request, not a second key
    if len(set(re.findall(profile.key_re, re.sub(r"\(#\d+\)\s*$", "", subject)))) > 1:
        return "multi", key
    return "ok", key


# ---- Step 1: strict SZZ (PREREG.md steps 1-5) ----

def szz_select(repo, out_dir, log=print):
    """Writes selected.jsonl, excluded.tsv, select_stats.json in out_dir; returns (rows, stats, n_commits_in_window)."""
    p = repo.p
    args = ["log", "--first-parent", p.branch]
    if p.since:
        args.append("--since=" + p.since)
    if p.until:
        args.append("--until=" + p.until)
    out = repo.git(*args, "--format=%H\t%cI\t%s")
    rows = [l.split("\t", 2) for l in out.splitlines() if l]
    rows.sort(key=lambda r: r[1])
    seen_B, stats, selected = set(), {}, []
    sel = open(os.path.join(out_dir, "selected.jsonl"), "w")
    exc = open(os.path.join(out_dir, "excluded.tsv"), "w")

    def ex(F, why):
        stats[why] = stats.get(why, 0) + 1
        exc.write(f"{F}\t{why}\n")

    for F, fdate, subj in rows:
        status, key = fix_key(p, subj)
        if not status:
            continue
        if status == "multi":
            ex(F, "multi_key"); continue
        if p.bug_keys is not None and key not in p.bug_keys:
            continue
        if "revert" in subj.lower():
            ex(F, "revert"); continue
        stats["F_candidates"] = stats.get("F_candidates", 0) + 1
        fixlines = parse_fix_lines(repo.git("diff", "-U0", "--no-renames", F + "^", F), repo.is_src, repo.trivial)
        if not (FIX_LINES[0] <= len(fixlines) <= FIX_LINES[1]):
            ex(F, "fixlines_0" if not fixlines else "fixlines_gt30"); continue
        blamed, ok = [], True
        for path, n, text in fixlines:
            b = repo.git("blame", "-w", "--porcelain", "-L", f"{n},{n}", F + "^", "--", path)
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
        head = repo.git("show", "-s", "--format=%cI%x00%P%x00%s%x00%b", B).split("\x00")
        if len(head) < 4:
            ex(F, "B_unreadable"); continue
        bdate, parents, bsubj, bbody = head[0].strip(), head[1], head[2], head[3]
        pr = repo.pr_number(bsubj, bbody)
        if p.pr_required and not pr:
            ex(F, "B_no_pr_number"); continue
        if len(parents.split()) != 1 or "revert" in bsubj.lower():
            ex(F, "B_merge_or_revert"); continue
        if p.b_since and bdate < p.b_since:
            ex(F, "B_before_" + p.b_since[:4]); continue
        if B in seen_B:
            ex(F, "B_already_counted"); continue
        seen_B.add(B)
        size = 0
        for l in repo.git("show", "--numstat", "--format=", "--no-renames", B).splitlines():
            a, d, path = l.split("\t", 2)
            if a != "-" and repo.is_src(path):
                size += int(a) + int(d)
        rec = {"F": F, "F_date": fdate, "F_subject": subj, "key": key, "B": B, "B_date": bdate,
               "B_subject": bsubj, "pr": pr, "B_src_lines": size, "primary": size <= MAX_B_SRC_LINES,
               "broken": blamed}
        sel.write(json.dumps(rec) + "\n"); sel.flush()
        selected.append(rec)
        stats["selected"] = stats.get("selected", 0) + 1
    json.dump(stats, open(os.path.join(out_dir, "select_stats.json"), "w"), indent=1)
    return selected, stats, len(rows)


# ---- Step 2: decoy filters 1-4 (RULE.md "Decoys") ----

def decoy_filters(repo, sel, approved=None, force_basis=None):
    """approved: None (filter 2 not applied) or a function B-row -> bool.
    Returns (candidates, funnel, failed_added_check, failed_file_count, basis)."""
    funnel = {"selected (strict SZZ)": len(sel)}
    rows = [r for r in sel if r["B_src_lines"] <= MAX_B_SRC_LINES]
    funnel["1 primary size <=150 src lines"] = len(rows)
    if approved is not None:
        rows = [r for r in rows if approved(r)]
        funnel["2 approved by a non-author"] = len(rows)
    keep, notadded = [], []
    for r in rows:
        paths = sorted({b["path_in_B"] for b in r["broken"]})
        add, _ = repo.added_lines(r["B"], paths)
        bad = [(b["path_in_B"], b["orig_line"]) for b in r["broken"] if b["orig_line"] not in add.get(b["path_in_B"], ())]
        if bad:
            notadded.append({"B": r["B"], "pr": r["pr"], "key": r["key"], "not_added": bad,
                             "n_broken": len(r["broken"])})
        else:
            keep.append(r)
    funnel["3 every broken line is a + line of B"] = len(keep)
    cands = []
    for r in keep:
        fa, fs, flist = repo.files_of(r["B"])
        src, per_mod, total = repo.numstat(r["B"])
        cands.append({"B": r["B"], "pr": r["pr"], "subject": r["B_subject"], "B_date": r["B_date"],
                      "module": module_of(per_mod), "modules": per_mod, "files_all": fa, "files_src": fs,
                      "file_list": flist, "src_lines": src, "changed_lines_all": total, "F": r["F"],
                      "F_date": r["F_date"], "F_subject": r["F_subject"], "key": r["key"],
                      "days_B_to_F": (date(r["F_date"]) - date(r["B_date"])).days,
                      "broken": [{"path": b["path_in_B"], "line": b["orig_line"], "text": b["text"].strip()}
                                 for b in r["broken"]]})
    n_all = sum(1 for c in cands if c["files_all"] <= MAX_FILES)
    basis = force_basis or ("all" if n_all >= MIN_FOR_ALL_BASIS else "src")
    out = [c for c in cands if c["files_" + basis] <= MAX_FILES]
    funnel[f"4 file count ({basis}) <=5"] = len(out)
    funnel["(for reference) file count (all) <=5"] = n_all
    funnel["(for reference) file count (src) <=5"] = sum(1 for c in cands if c["files_src"] <= MAX_FILES)
    failed_files = [{"pr": c["pr"], "B": c["B"], "files_all": c["files_all"], "files_src": c["files_src"]}
                    for c in cands if c not in out]
    return out, funnel, notadded, failed_files, basis
