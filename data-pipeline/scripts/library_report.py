"""LIBRARY-REPORT.md for `pnpm decoy-library`: what was searched, the funnel at every step, and the drills."""
import os


def _row(label, n):
    return f"| {label} | {n} |"


def write_report(out, *, name, args, profile, n_window, szz_stats, dfunnel, cfunnel, basis, decoys, controls,
                 drill_set, approval_source, hand, notes, default_pattern, sizes):
    s = szz_stats
    excluded = {k: v for k, v in s.items() if k not in ("F_candidates", "selected")}
    window = ("from " + profile.since[:10] if profile.since else "over all of its history") + \
        (" to " + profile.until[:10] if profile.until else "")
    L = [f"# Drill library: {name}", "",
         f"Built by `pnpm decoy-library` from `{args.repo}` ({profile.branch} at `{drill_set['kafka_head'][:12]}`), with the "
         "rule Decoy's Kafka library uses (`data-pipeline/library/RULE.md`, strict SZZ from "
         "`data-pipeline/kafka_reviews/PREREG.md`).", "",
         "## What it searched", "",
         f"- Fix commits: first-parent commits on `{profile.branch}`, {window}, whose subject matches "
         + ("the default fix pattern (an issue key with fix or bug wording, or `fix #123`)" if default_pattern
            else f"`{profile.fix_pattern}`")
         + (f", and whose key is in the bug-key list ({len(profile.bug_keys)} keys)" if profile.bug_keys is not None else "")
         + ". One key per subject; reverts left out.",
         f"- Source files: `{'`, `'.join(profile.src_ext)}`, outside test, fixture, example and benchmark paths.",
         "- Approval: " + (f"a non-author approval is required, read from {approval_source}." if approval_source else
                           "not checked (no review data given; pass `--github owner/repo` to read approvals with `gh`)."),
         "- Hand check: " + ("applied from " + str(args.hand_check) + "." if hand else
                             "not applied; every decoy that passed filters 1-4 is in the library."),
         ""]
    L += ["## Funnel: fixes to decoys", "", "| Step | Count |", "|---|---|",
          _row("first-parent commits in the window", n_window)]
    if "multi_key" in excluded:
        L.append(_row("subjects naming more than one key (left out)", excluded.pop("multi_key")))
    if "revert" in excluded:
        L.append(_row("reverts (left out)", excluded.pop("revert")))
    L.append(_row("fix commits F", s.get("F_candidates", 0)))
    for k, v in sorted(excluded.items(), key=lambda kv: -kv[1]):
        L.append(_row(f"&nbsp;&nbsp;excluded: {k.replace('_', ' ')}", v))
    L.append(_row("strict SZZ: one commit B wrote every line the fix changed", s.get("selected", 0)))
    for k, v in dfunnel.items():
        if k.startswith("selected"):
            continue
        L.append(_row(k.replace("<=", "≤"), v))
    L += ["", f"File-count basis: {basis} files (RULE.md filter 4: 'all' when at least 12 decoys pass on it).", ""]
    L += ["## Funnel: controls", "", "| Step | Count |", "|---|---|"]
    for k, v in cfunnel.items():
        if k != "per decoy":
            L.append(_row(k, v))
    L += ["", "## The library", "",
          f"{len(decoys)} decoys, {len(controls)} controls, **{len(drill_set['batches'])} playable drills** "
          "(a drill is a decoy with two controls).", "",
          "| Drill | Decoy | Key | Fixed after | Changed lines (all files) | Controls |", "|---|---|---|---|---|---|"]
    by_id = {i["item_id"]: i for i in drill_set["items"]}
    for n, b in enumerate(drill_set["batches"], 1):
        d = by_id[b["decoy"]]
        L.append(f"| {n} | `{d['sha'][:10]}` {d['title'][:60]} | {d['key']} | {d['days_to_fix']} days | "
                 f"{sum(f['added'] + f['deleted'] for f in d['files'])} | {', '.join('`' + by_id[c]['sha'][:10] + '`' for c in b['controls'])} |")
    short = [i for i in drill_set["items"] if i["kind"] == "decoy" and i["item_id"] not in {b["decoy"] for b in drill_set["batches"]}]
    if short:
        L += ["", f"{len(short)} decoy(s) found fewer than two controls and are kept in the file but not dealt: "
              + ", ".join(f"`{i['sha'][:10]}`" for i in short) + "."]
    L += ["", "## Files", "",
          "- `drill_set.json`: items (decoys and controls), unified diffs, fix diffs, broken lines, drills.",
          f"- `snapshots.b64.ts`: every file before and after each change, gzip + base64 ({sizes[1]:,} bytes).",
          "- `MANIFEST.txt`: sha256 of every snapshot file.",
          "- `work/`: the intermediate files (selected.jsonl, excluded.tsv, decoys.json, controls.json, blame cache).", "",
          "Bundle it into both apps with `DECOY_LIBRARY=" + out + " pnpm build`."]
    if notes:
        L += ["", "## Notes from the run", ""] + [f"- {n}" for n in notes]
    open(os.path.join(out, "LIBRARY-REPORT.md"), "w").write("\n".join(L) + "\n")
