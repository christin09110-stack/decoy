"""Tests for the library rule and `pnpm decoy-library`. Run: python3 data-pipeline/scripts/test_repo_library.py

Builds a small git repository with a known history (one bug-introducing change, its fix, clean changes, a change
that is later edited, one referenced by a later commit), runs the whole command on it and checks every step.
`--write-fixture <dir>` also copies the library it builds there (packages/core/test/fixtures/team-library).
"""
import hashlib, json, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from decoy_rule import KAFKA, DEFAULT_FIX_PATTERN, Repo, fix_key, parse_fix_lines, team_profile, trivial  # noqa: E402
import repo_library  # noqa: E402

PASSED = []


def test(fn):
    fn()
    PASSED.append(fn.__name__)
    return fn


# ---- unit: shared definitions ----

@test
def default_pattern_finds_keyed_fixes():
    p = team_profile("x")
    assert fix_key(p, "DEMO-7: fix clamp for large values") == ("ok", "DEMO-7")
    assert fix_key(p, "[LANG-1840] Fix NPE in toString") == ("ok", "LANG-1840")
    assert fix_key(p, "Fix wrong offset (ABC-12)") == ("ok", "ABC-12")
    assert fix_key(p, "Bug ABC-3: off by one") == ("ok", "ABC-3")
    assert fix_key(p, "fixes #123 parser crash") == ("ok", "#123")
    assert fix_key(p, "Fixed #9") == ("ok", "#9")


@test
def default_pattern_skips_non_fixes():
    p = team_profile("x")
    assert fix_key(p, "DEMO-7: add clamp") == (None, None)
    assert fix_key(p, "Refactor the parser") == (None, None)
    assert fix_key(p, "prefix handling for DEMO-7") == (None, None)  # "prefix" is not "fix"


@test
def two_keys_in_a_fix_subject_exclude_it():
    assert fix_key(team_profile("x"), "DEMO-7 DEMO-8: fix both")[0] == "multi"
    assert fix_key(team_profile("x"), "fix DEMO-7, see #12")[0] == "multi"
    assert fix_key(team_profile("x"), "[LANG-1840] Fix NPE in toString (#1889)") == ("ok", "LANG-1840")


@test
def custom_pattern_group_is_the_key():
    p = team_profile("x", fix_pattern=r"^BUG(\d+):")
    assert fix_key(p, "BUG42: wrong total") == ("ok", "42")


@test
def kafka_pattern_is_anchored_like_prereg():
    assert fix_key(KAFKA, "KAFKA-123: Fix x (#1)") == ("ok", "KAFKA-123")
    assert fix_key(KAFKA, "[KAFKA-123] Fix x (#1)") == (None, None)
    assert fix_key(KAFKA, "Add note about KAFKA-15653 (#14689)") == (None, None)
    assert fix_key(KAFKA, "KAFKA-1; KAFKA-2: two (#3)")[0] == "multi"


@test
def source_files_skip_tests_in_any_language():
    r = Repo(".", team_profile("x", src_ext=(".java", ".ts", ".py")))
    assert r.is_src("lib/src/main/java/A.java")
    assert r.is_src("src/app.ts")
    assert not r.is_src("test/A.java")              # top-level test dir
    assert not r.is_src("src/app.test.ts")
    assert not r.is_src("src/__tests__/app.ts")
    assert not r.is_src("pkg/test_util.py")
    assert not r.is_src("README.md")
    k = Repo(".", KAFKA)
    assert k.is_src("clients/src/main/java/A.java")
    assert not k.is_src("clients/src/test/java/A.java")
    assert not k.is_src("clients/src/main/A.ts")


@test
def trivial_lines():
    assert trivial("") and trivial("  }); ") and trivial("import x.y;") and trivial(" // c") and trivial(" * doc")
    assert not trivial("return a + b;")
    r = Repo(".", team_profile("x", src_ext=(".py",)))
    assert r.trivial("# comment", "a.py") and r.trivial("from x import y", "a.py")
    assert not r.trivial("# comment", "a.java")  # Java keeps Kafka's definition
    assert not Repo(".", KAFKA).trivial("# comment", "a.py")


@test
def fix_lines_are_deleted_non_trivial_source_lines():
    diff = "\n".join(["diff --git a/lib/A.java b/lib/A.java", "--- a/lib/A.java", "+++ b/lib/A.java",
                      "@@ -10,3 +10,3 @@", "-    return min;", "-    }", "+    return max;", "+    }",
                      "--- a/lib/src/test/ATest.java", "+++ b/lib/src/test/ATest.java", "@@ -1 +1 @@", "-assert x;", "+assert y;"])
    r = Repo(".", team_profile("x"))
    assert parse_fix_lines(diff, r.is_src, r.trivial) == [("lib/A.java", 10, "    return min;")]


# ---- end to end on a known history ----

def git(cwd, *a, date=None):
    env = dict(os.environ, GIT_AUTHOR_NAME="Dev", GIT_AUTHOR_EMAIL="dev@example.com", GIT_COMMITTER_NAME="Dev",
               GIT_COMMITTER_EMAIL="dev@example.com", GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
    if date:
        env["GIT_AUTHOR_DATE"] = env["GIT_COMMITTER_DATE"] = date
    return subprocess.run(["git", *a], cwd=cwd, env=env, check=True, capture_output=True, text=True).stdout


def java(cls, body):
    return f"package demo;\n\npublic class {cls} {{\n{body}}}\n"


def helper(name, factor):
    """A nine-line class (B's size) that nothing edits again."""
    m = name.lower()
    return (f"package demo;\npublic class {name} {{\n    public static int {m}(int seed) {{\n        int total = seed;\n"
            f"        total += seed * {factor};\n        total -= seed / 2;\n        return total;\n    }}\n}}\n")


def build_history(root):
    src = os.path.join(root, "lib", "src", "main", "java", "demo")
    tst = os.path.join(root, "lib", "src", "test", "java", "demo")
    os.makedirs(src)
    os.makedirs(tst)
    w = lambda p, t: open(p, "w").write(t)  # noqa: E731
    day = iter(range(1, 400))
    commit = lambda msg: git(root, "commit", "-q", "-m", msg, date=_date(next(day)))  # noqa: E731
    git(root, "init", "-q", "-b", "main")
    first = "".join(f"    public static int times{k}(int x) {{\n        return x * {k};\n    }}\n" for k in (2, 3, 4, 5))
    w(os.path.join(src, "MathUtil.java"), java("MathUtil", first))  # 16 lines: outside B's size band
    w(os.path.join(root, "README.md"), "demo\n")
    git(root, "add", "-A"); commit("Initial import")
    # clean changes in the same module, about the size of B
    for name in ("Alpha", "Bravo", "Charlie", "Delta"):
        w(os.path.join(src, f"{name}.java"), helper(name, 3))
        git(root, "add", "-A"); commit(f"Add {name} weighting")
    # B: introduces the bug (returns min where it should return max)
    w(os.path.join(src, "MathUtil.java"), java("MathUtil", first + (
        "    public static int clamp(int x, int min, int max) {\n        if (x < min) {\n            return min;\n"
        "        }\n        if (x > max) {\n            return min;\n        }\n        return x;\n    }\n")))
    w(os.path.join(tst, "MathUtilTest.java"), java("MathUtilTest", "    void clampLow() { assert MathUtil.clamp(-1, 0, 5) == 0; }\n"))
    git(root, "add", "-A"); commit("Add clamp to MathUtil")
    # Delta is edited later (fails control check 4); Charlie is named by a later commit (fails check 5)
    w(os.path.join(src, "Delta.java"), helper("Delta", 3).replace("seed / 2", "seed / 4"))
    git(root, "add", "-A"); commit("Tune Delta weighting")
    w(os.path.join(root, "README.md"), "demo\n\nFollow-up to Add Charlie weighting.\n")
    git(root, "add", "-A"); commit("Docs: follow-up to Add Charlie weighting")
    # a fix that only adds lines (no line to blame), a two-key fix, a non-fix
    w(os.path.join(src, "MathUtil.java"), open(os.path.join(src, "MathUtil.java")).read().replace(
        "    public static int times2", "    public static final int LIMIT = 10;\n    public static int times2"))
    git(root, "add", "-A"); commit("DEMO-5: fix missing LIMIT constant")
    w(os.path.join(src, "Alpha.java"), helper("Alpha", 3) + "// end\n")
    git(root, "add", "-A"); commit("DEMO-6 DEMO-8: fix two things at once")
    # F: the fix of B's line
    w(os.path.join(src, "MathUtil.java"), open(os.path.join(src, "MathUtil.java")).read().replace(
        "        if (x > max) {\n            return min;", "        if (x > max) {\n            return max;"))
    git(root, "add", "-A"); commit("DEMO-7: fix clamp returning min for values above max")


def _date(n):
    return f"2024-{1 + (n - 1) // 28:02d}-{1 + (n - 1) % 28:02d}T12:00:00Z"


@test
def whole_command_on_a_known_history():
    tmp = tempfile.mkdtemp(prefix="decoy-lib-test-")
    try:
        repo = os.path.join(tmp, "demo-service")
        os.makedirs(repo)
        build_history(repo)
        out = repo_library.main(["--repo", repo, "--out", os.path.join(tmp, "lib"), "--src-ext", ".java",
                                 "--issue-url", "https://jira.example.com/browse/{key}"])
        ds = json.load(open(os.path.join(out, "drill_set.json")))
        decoys = [i for i in ds["items"] if i["kind"] == "decoy"]
        controls = [i for i in ds["items"] if i["kind"] == "control"]
        assert len(decoys) == 1 and len(controls) == 2 and len(ds["batches"]) == 1, (len(decoys), len(controls))
        d = decoys[0]
        assert d["original_subject"] == "Add clamp to MathUtil" and d["key"] == "DEMO-7"
        assert d["title"] == "Add clamp to MathUtil" and d["pr"] == 0 and d["item_id"] == "d" + d["sha"][:10]
        assert [(b["path"], b["text"]) for b in d["broken"]] == [("lib/src/main/java/demo/MathUtil.java", "return min;")]
        assert d["broken"][0]["line"] == 21  # 3 header lines, 12 for times2..times5, then clamp line 6
        assert "return max;" in d["fix"]["diff"] and d["fix"]["subject"].startswith("DEMO-7")
        assert "kafka_review" not in d
        picked = sorted(c["original_subject"] for c in controls)
        assert picked == ["Add Alpha weighting", "Add Bravo weighting"], picked  # Charlie named later, Delta edited
        assert all(c["pairs_with"] == d["item_id"] and c["era_matched"] for c in controls)
        assert ds["library"] == {"kind": "team", "name": "demo-service", "sandbox_repo": "demo-service-drills",
                                 "issue_url": "https://jira.example.com/browse/{key}", "pr_url": None, "commit_url": None}
        # manifest hashes match the snapshots, which are `git show` bytes
        import base64, gzip
        b64 = re.search(r"'([^']*)'", open(os.path.join(out, "snapshots.b64.ts")).read()).group(1)
        snaps = json.loads(gzip.decompress(base64.b64decode(b64)))
        for ln in open(os.path.join(out, "MANIFEST.txt")).read().strip().splitlines():
            iid, side, path, want = ln.split("\t")
            txt = snaps[iid][side][path]
            assert (hashlib.sha256(txt.encode()).hexdigest() if txt is not None else "deleted") == want
            if txt is not None:
                rev = ds["items"][[i["item_id"] for i in ds["items"]].index(iid)]["sha" if side == "head" else "parent_sha"]
                assert txt == git(repo, "show", f"{rev}:{path}")
        report = open(os.path.join(out, "LIBRARY-REPORT.md")).read()
        for row in ("| fix commits F | 2 |", "| subjects naming more than one key (left out) | 1 |",
                    "excluded: fixlines 0 | 1 |", "| strict SZZ: one commit B wrote every line the fix changed | 1 |",
                    "| controls drawn | 2 |", "| size/module/files candidates (sum over decoys) | 4 |",
                    "Approval: not checked", "**1 playable drills**"):
            assert row in report, row
        assert "kafka" not in json.dumps(ds["library"]).lower()
        if "--write-fixture" in sys.argv:
            dest = sys.argv[sys.argv.index("--write-fixture") + 1]
            os.makedirs(dest, exist_ok=True)
            for f in ("drill_set.json", "snapshots.b64.ts", "MANIFEST.txt"):
                shutil.copy(os.path.join(out, f), os.path.join(dest, f))
    finally:
        shutil.rmtree(tmp)


@test
def default_pattern_constant_is_what_team_profiles_use():
    assert team_profile("x").fix_pattern == DEFAULT_FIX_PATTERN


if __name__ == "__main__":
    print(f"{len(PASSED)} passed: " + ", ".join(PASSED))
