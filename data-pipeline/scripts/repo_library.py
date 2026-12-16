"""`pnpm decoy-library`: build a drill library from any team's git repository.

    pnpm decoy-library --repo <path> [--fix-pattern <regex>] [--since <date>] [--src-ext .java,.ts] [--out <dir>]

Runs the rule Kafka's library was built with (decoy_rule.py, control_draw.py, drill_writer.py):
  1. fix commits F (issue key with fix/bug wording, or "fix #123"), strict SZZ back to the one commit B that wrote
     every line F deleted or changed;
  2. decoy filters: B's source lines <= 150, approved by a non-author (only with --github or --approvals), every
     broken line is one of B's own added lines, file count <= 5, optional hand check (--hand-check);
  3. two clean controls per decoy, same module, size within 30%, file count within 1, every added line still B's
     own at HEAD, never referenced by a later commit; seed 20261216, era-matched first;
  4. drill_set.json, snapshots.b64.ts, MANIFEST.txt (the schema packages/core loads) and LIBRARY-REPORT.md.

Use it with `DECOY_LIBRARY=<out> pnpm build`.
"""
import argparse, dataclasses, json, os, re, shutil, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from control_draw import HeadBlame, draw_controls  # noqa: E402
from decoy_rule import DEFAULT_FIX_PATTERN, KAFKA, Repo, decoy_filters, szz_select, team_profile  # noqa: E402
from drill_writer import Cleaner, build_item, write_library  # noqa: E402
from library_report import write_report  # noqa: E402

DEFAULT_EXT = ".java,.scala,.kt,.groovy,.ts,.tsx,.js,.jsx,.mjs,.py,.go,.rb,.cs,.c,.cc,.cpp,.h,.hpp,.rs,.php,.swift"


def parse_args(argv):
    a = argparse.ArgumentParser(prog="decoy-library", description=__doc__.split("\n\n")[0])
    a.add_argument("--repo", required=True, help="local git repository (working tree or bare)")
    a.add_argument("--fix-pattern", default=None, help="regex on the fix commit subject; group 1 is the issue key")
    a.add_argument("--since", default=None, help="fix commits on or after this date (YYYY-MM-DD)")
    a.add_argument("--until", default=None, help="fix commits before this date")
    a.add_argument("--src-ext", default=DEFAULT_EXT, help="comma-separated source extensions")
    a.add_argument("--out", default=None, help="output directory (default ./decoy-library/<name>)")
    a.add_argument("--name", default=None, help="library name shown in the apps (default: repository name)")
    a.add_argument("--branch", default="HEAD")
    a.add_argument("--github", default=None, metavar="OWNER/REPO",
                   help="read pull request approvals with the gh CLI and link PRs/commits on GitHub")
    a.add_argument("--bug-keys", action="append", default=[], metavar="FILE",
                   help="only these issue keys count as bugs (a Jira search export with issues[].key, or one key per line)")
    a.add_argument("--approvals", default=None, metavar="FILE", help="jsonl rows {B, approved} instead of --github")
    a.add_argument("--hand-check", default=None, metavar="FILE", help='{"<pr or B sha>": {"pass": bool, "note": str}}')
    a.add_argument("--require-pr", action="store_true", help="B and controls must carry a pull request number")
    a.add_argument("--b-since", default=None, help="B and controls dated on or after this")
    a.add_argument("--issue-url", default=None, help="link template for issue keys, e.g. https://jira.example.com/browse/{key}")
    a.add_argument("--commit-url", default=None, help="link template for commits, e.g. https://git.example.com/c/{sha}")
    a.add_argument("--pr-url", default=None, help="link template for pull requests, e.g. https://git.example.com/pr/{pr}")
    a.add_argument("--profile", choices=["team", "kafka"], default="team",
                   help="kafka: the frozen Kafka rule (trunk, KAFKA keys, 2023-2024 fixes, B since 2019, PR required)")
    return a.parse_args(argv)


def git_dir_of(path):
    r = subprocess.run(["git", "-C", path, "rev-parse", "--absolute-git-dir"], capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit(f"{path} is not a git repository")
    return r.stdout.strip()


def read_keys(files):
    keys = set()
    for f in files:
        txt = open(f).read()
        try:
            keys |= {i["key"] for i in json.loads(txt)["issues"]}
        except (ValueError, KeyError, TypeError):
            keys |= {ln.strip() for ln in txt.splitlines() if ln.strip()}
    return keys


def gh_approved(owner_repo, prs, log):
    """{pr: bool} — APPROVED review by someone other than the PR author, read with `gh api`."""
    if not shutil.which("gh"):
        log("gh not found: approval filter not applied")
        return None
    res = {}
    for pr in sorted(prs):
        pull = subprocess.run(["gh", "api", f"repos/{owner_repo}/pulls/{pr}", "--jq", ".user.login"],
                              capture_output=True, text=True)
        revs = subprocess.run(["gh", "api", "--paginate", f"repos/{owner_repo}/pulls/{pr}/reviews",
                               "--jq", '.[] | select(.state=="APPROVED") | .user.login'], capture_output=True, text=True)
        if pull.returncode != 0 or revs.returncode != 0:
            log(f"gh could not read PR #{pr}: approval filter not applied")
            return None
        author = pull.stdout.strip()
        res[pr] = any(u and u != author for u in revs.stdout.split())
    return res


def make_profile(args, name):
    exts = tuple(e if e.startswith(".") else "." + e for e in args.src_ext.split(",") if e.strip())
    bug_keys = read_keys(args.bug_keys) if args.bug_keys else None
    if args.profile == "kafka":
        return dataclasses.replace(KAFKA, bug_keys=bug_keys)
    p = team_profile(name, src_ext=exts, fix_pattern=args.fix_pattern, since=args.since, until=args.until,
                     b_since=args.b_since, bug_keys=bug_keys, pr_required=args.require_pr, branch=args.branch)
    return p


def links(args):
    gh = f"https://github.com/{args.github}" if args.github else None
    return {"issue_url": args.issue_url,
            "pr_url": args.pr_url or (gh + "/pull/{pr}" if gh else None),
            "commit_url": args.commit_url or (gh + "/commit/{sha}" if gh else None)}


def item_id(kind, pr, sha):
    return f"{kind[0]}{pr}" if pr else f"{kind[0]}{sha[:10]}"


def main(argv=None):
    args = parse_args(argv if argv is not None else sys.argv[1:])
    gdir = git_dir_of(args.repo)
    name = args.name or os.path.basename(os.path.abspath(args.repo).rstrip("/")).removesuffix(".git")
    out = os.path.abspath(args.out or os.path.join("decoy-library", name))
    work = os.path.join(out, "work")
    os.makedirs(work, exist_ok=True)
    notes = []

    def log(m):
        print(m, flush=True)
        if m.startswith(("gh ", "approval")):
            notes.append(m)

    profile = make_profile(args, name)
    repo = Repo(gdir, profile)
    if not repo.git("rev-parse", profile.branch).strip():
        sys.exit(f"branch {profile.branch} not found in {args.repo}")
    log(f"1/4 strict SZZ over fix commits in {args.repo}")
    sel, szz_stats, n_window = szz_select(repo, work, log)

    approved, approval_source = None, None
    if args.approvals:
        rows = {json.loads(l)["B"]: json.loads(l) for l in open(args.approvals)}
        approved, approval_source = (lambda r: bool(rows.get(r["B"], {}).get("approved"))), args.approvals
    elif args.github:
        small = {r["pr"] for r in sel if r["B_src_lines"] <= 150 and r["pr"]}
        got = gh_approved(args.github, small, log)
        if got is not None:
            approved, approval_source = (lambda r: bool(got.get(r["pr"]))), f"GitHub reviews of {args.github} (gh)"
    log("2/4 decoy filters")
    cands, dfunnel, notadded, failed_files, basis = decoy_filters(repo, sel, approved=approved)
    hand = json.load(open(args.hand_check)) if args.hand_check else None
    decoys = []
    for c in cands:
        h = hand and (hand.get(str(c["pr"])) or hand.get(c["B"]) or hand.get(c["B"][:10]))
        if hand is not None and not (h and h.get("pass")):
            continue
        decoys.append({**c, "hand_check": h["note"] if h else ""})
    decoys.sort(key=lambda d: d["B_date"])
    if hand is not None:
        dfunnel["5 hand check passed"] = len(decoys)
    json.dump({"basis": basis, "candidates": cands, "failed_added_check": notadded, "failed_file_count": failed_files},
              open(os.path.join(work, "decoy_candidates.json"), "w"), indent=1)
    json.dump([{k: v for k, v in d.items() if k != "modules"} for d in decoys],
              open(os.path.join(work, "decoys.json"), "w"), indent=1)

    log(f"3/4 drawing controls for {len(decoys)} decoys")
    with open(os.path.join(work, "controls_progress.jsonl"), "w") as prog:
        controls, cfunnel = draw_controls(repo, decoys, {r["B"] for r in sel}, basis,
                                          HeadBlame(repo, os.path.join(work, "blame_cache")), progress=prog, log=log)
    json.dump(controls, open(os.path.join(work, "controls.json"), "w"), indent=1)

    log("4/4 writing the drill set")
    drill_set, sizes = write_drill_set(repo, args, name, out, decoys, controls)
    write_report(out, name=name, args=args, profile=profile, n_window=n_window, szz_stats=szz_stats,
                 dfunnel=dfunnel, cfunnel=cfunnel, basis=basis, decoys=decoys, controls=controls,
                 drill_set=drill_set, approval_source=approval_source, hand=hand is not None, notes=notes,
                 default_pattern=profile.fix_pattern == DEFAULT_FIX_PATTERN, sizes=sizes)
    log(f"{len(decoys)} decoys, {len(controls)} controls, {len(drill_set['batches'])} drills -> {out}")
    return out


def write_drill_set(repo, args, name, out, decoys, controls):
    cleaner = Cleaner(repo.p.title_key_re)
    snapshots, items, batches = {}, [], []
    for d in decoys:
        # pr is a number in the app's schema; 0 marks a change that has no pull request
        rec = build_item(repo, cleaner, "decoy", d["B"], {**d, "pr": d["pr"] or 0}, snapshots, item_id("decoy", d["pr"], d["B"]))
        paths = sorted({b["path"] for b in d["broken"]})
        fsubj = repo.git_strict("log", "-1", "--format=%s%n%b", d["F"])
        fs, _, fbody = fsubj.partition("\n")
        rec.update({
            "key": d["key"],
            "fix": {"sha": d["F"], "pr": repo.pr_number(fs.strip(), fbody), "date": d["F_date"], "subject": d["F_subject"],
                    "diff": repo.git_strict("diff", "-U3", "-M", d["F"] + "^", d["F"], "--", *paths)},
            "days_to_fix": d["days_B_to_F"],
            "broken": [{"path": b["path"], "line": b["line"], "text": b["text"]} for b in d["broken"]],
            "bug_note": d["hand_check"] or f"The later fix: {d['F_subject'].strip()}",
            "hand_check": d["hand_check"],
        })
        items.append(rec)
        mine = [c for c in controls if c["pairs_with_decoy_sha"] == d["B"]]
        for c in mine:
            crec = build_item(repo, cleaner, "control", c["sha"], {**c, "pr": c["pr"] or 0}, snapshots,
                              item_id("control", c["pr"], c["sha"]))
            crec.update({"pairs_with": rec["item_id"], "era_matched": c["era_matched"]})
            items.append(crec)
        if len(mine) >= 2:
            batches.append({"decoy": rec["item_id"], "controls": [item_id("control", c["pr"], c["sha"]) for c in mine[:2]]})
    head = repo.git("rev-parse", repo.p.branch).strip()
    drill_set = {
        "source": f"{name}; fixes matched by commit subject",
        "kafka_head": head,
        "rule": "data-pipeline/library/RULE.md, applied by data-pipeline/scripts/repo_library.py",
        "library": {"kind": "team", "name": name, "sandbox_repo": sandbox_name(name), **links(args)},
        "items": items,
        "batches": batches,
    }
    sizes = write_library(out, drill_set, snapshots, "pnpm decoy-library (data-pipeline/scripts/repo_library.py)",
                          f"Files from {name}")
    return drill_set, sizes


def sandbox_name(name):
    slug = re.sub(r"[^a-z0-9-]+", "-", name.lower()).strip("-") or "team"
    return f"{slug[:40]}-drills"


if __name__ == "__main__":
    main()
