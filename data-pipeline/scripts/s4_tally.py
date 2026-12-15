"""S4: apply the hand calls to the automatic scoring and recompute the headline. Writes handcheck/HANDCHECK.md and
handcheck/handcheck_calls.json. Hand calls below were made by reading handcheck/anchors.md (from s4_anchor.py), the
comment's diff_hunk, and the file at B (git show B:path). Anchoring rule for the hand call: find the line the comment
was attached to (by its code, following it through later PR revisions and edits) in the file as B committed it; hit if
that line, or the comment's multi-line span, is within +-3 lines of a broken line. Same +-3 window as PREREG, any
non-author comment counts, nits included.

about_bug is NOT pre-registered: one reader's opinion of whether the hit comment pointed at the defect F fixed
(Yes / Partly / No). It is colour only and never changes a count.
"""
import json, math, os

DP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# pr: (hand_call, reason, about_bug or None)
CALLS = {
    # ---- automatic hits, primary set (<=150 lines), approved ----
    11920: ("hit", "dajac's two comments sit on lines 207 and 209 (comment line and sibling field), 1 from broken 208", "No"),
    13828: ("hit", "comments sit on broken lines 240/241 themselves ('use the constant')", "No"),
    13489: ("hit", "'bypass => bypasses' on the code comment at 990, 2 above broken 992", "No"),
    11220: ("hit", "naming nits on the method lines 78 and 83, 1 above broken 79 and 84", "No"),
    9726: ("hit", "comment on the `if` guard at 439, directly above broken 440", "No"),
    13408: ("hit", "nit on the newIsr list line, which became broken line 88 (LinkedList -> ArrayList)", "No"),
    14009: ("hit", "comments on the lag return; the review produced broken line 122 itself", "Partly"),
    14115: ("hit", "'should this be info?' on the log call at 304, 1 above broken 305", "No"),
    12850: ("hit", "thread on `this.data = new LeaveGroupResponseData()` in the v0-v2 branch, rewritten into broken 70-72",
            "No"),
    14852: ("miss", "the filter/collect lines commented on sit 6-10 lines below broken 304-305 in B (4-5 lines in the "
                    "commented revision); auto compared revision line 308 with B's numbering", None),
    16048: ("hit", "nit on the code comment at 95, 2 above the broken regex at 97", "No"),
    6073: ("hit", "comments on the TimeoutException message lines (986, 990), inside broken 985-996", "No"),
    14992: ("hit", "javadoc request on broken constructor line 248", "No"),
    17192: ("hit", "'is this description \"migration to zk\" correct?' on broken message line 970", "Yes"),
    17684: ("hit", "'this condition depends on the project folder name' on broken line 96", "Yes"),
    7887: ("hit", "comment on broken condition line 105 (negative interval as the disable switch)", "No"),
    # ---- automatic hits, other sizes or not approved ----
    11572: ("hit", "suggestion on broken line 787 and comments at 758-759, within 2 of broken 760", "No"),
    12870: ("hit", "comments on broken line 237 and the line 2 above broken 235", "No"),
    11323: ("hit", "log-message comment spans 491-499, covering broken 493-496", "Partly"),
    13374: ("hit", "help-text comment placed at 121, 1 above broken 122", "Partly"),
    13429: ("hit", "suggestions on broken line 242 and its neighbours", "No"),
    13275: ("hit", "log nit on 297, 1 below broken 296", "No"),
    12207: ("hit", "'update the message just below' at 235, 3 above broken 238", "Partly"),
    7577: ("hit", "'larger or equal?' on broken log line 280", "No"),
    13434: ("hit", "'should this be deserializedKey?' on broken line 92", "No"),
    6363: ("hit", "client-id sequence question on broken line 194", "Yes"),
    8900: ("hit", "'period at the end' on the code comment at 259, 2 above broken 261", "No"),
    14685: ("miss", "the trace-log line commented on is line 426 in B, 4 above broken 430 (PR not approved)", None),
    13204: ("hit", "try-with-resources comment on the Admin.create line (105), 2 from broken 103", "No"),
    14648: ("hit", "comments on broken store-supplier line 113", "Partly"),
    14835: ("hit", "comment-wording nit at 433, 2 above broken 435", "No"),
    13760: ("hit", "mimaison's suggestion spans revision lines 79-84, which became B 84-87, right after broken 83", "No"),
    13267: ("miss", "the commented `requestInFlight` line is 221 in B, 6 below broken 215; the sleep line is gone", None),
    14406: ("hit", "await comments placed at 941, 2 above broken 943", "No"),
    11781: ("hit", "log-level question at 283, 3 from broken 280", "No"),
    14118: ("hit", "WakedupFuture question at 42 (renamed WakeupFuture), 3 above broken 45", "Partly"),
    14774: ("hit", "guard-error question at 499, 3 from broken 496", "Partly"),
    14690: ("hit", "comment on broken line 172 (PR not approved)", "No"),
    14127: ("miss", "jeqo's suggestion spans the forEach block at B 250-262, 7 below broken 240-243", None),
    11777: ("hit", "'nit: indent' on broken line 43", "No"),
    13535: ("hit", "constructor-prefix question on broken line 40", "Yes"),
    16041: ("hit", "mjsax's comment is on the gauge lambda that became broken line 177 (tool failed to place it; "
                   "placed by hand; PR not approved)", "Partly"),
    17636: ("hit", "'split into two lines?' at 152, 2 from broken 150", "No"),
    12862: ("hit", "comments on broken log lines 127-130", "Yes"),
    16215: ("hit", "thread on broken line 899", "Partly"),
    # ---- seeded misses (seed 20261215) ----
    14746: ("hit", "lucasbru's thread sits on `wakeupTrigger.clearActiveTask()` in poll()'s finally block (revision "
                   "line 442, before a force-push), which is broken line 462 `wakeupTrigger.clearTask()` in B", "Partly"),
}
# misses outside the PREREG sample whose re-anchoring found a comment on the broken lines (extra check, not PREREG)
EXTRA = {
    12828: ("hit", "C0urante/imcdo thread on `new HttpClient(SSLUtils.createClientSideSslContextFactory(config))` "
                   "(revision line 52) which became broken line 61", "Yes"),
    9984: ("hit", "cadonna's 'It is illegal to unsubscribe a closed consumer' on `mainConsumer.unsubscribe()`, which "
                  "the review moved to broken line 1080", "Yes"),
    15048: ("hit", "comment on `formatStorageCmd(...)` (param renamed), which is broken line 90", "No"),
    11284: ("hit", "comment on the validateInteger line at 78, 1 above broken 79", "No"),
}


def wilson(k, n, z=1.96):
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return 100 * (c - h), 100 * (c + h)


def fmt(k, n):
    lo, hi = wilson(k, n)
    return f"**{k} of {n}** ({100 * k / n:.1f}%, Wilson 95% {lo:.1f}-{hi:.1f})"


def main():
    rows = {r["pr"]: r for r in map(json.loads, open(os.path.join(DP, "handcheck", "anchors.jsonl")))}
    calls = {}
    for pr, r in rows.items():
        auto = "hit" if r["auto_hit"] else "miss"
        if pr in CALLS:
            hand, why, about = CALLS[pr]
        elif r["prereg_item"] == "seeded_miss":
            near = [x["dist_to_broken_in_B"] for x in r["comments"] if x["dist_to_broken_in_B"] is not None]
            hand, about = "miss", None
            why = ("no non-author inline comment in the broken file(s)" if not r["comments"] else
                   f"{len(r['comments'])} non-author thread(s) in the broken file(s); nearest re-anchored is "
                   f"{min(near) if near else 'n/a'} lines away")
        else:
            hand, why, about = auto, "", None
        full = EXTRA.get(pr, (hand, why, about))
        calls[pr] = {"pr": pr, "key": r["key"], "primary": r["primary"], "approved": bool(r["approved"]),
                     "item": r["prereg_item"], "auto": auto, "hand": hand, "reason": why, "about_bug": about,
                     "full_check": full[0], "full_reason": full[1] if pr in EXTRA else "",
                     "full_about": full[2] if pr in EXTRA else about}
    json.dump(list(calls.values()), open(os.path.join(DP, "handcheck", "handcheck_calls.json"), "w"), indent=1)

    def tally(primary_only, field):
        sel = [c for c in calls.values() if c["approved"] and (c["primary"] or not primary_only)]
        return sum(1 for c in sel if c[field] == "miss"), len(sel)

    a_p, a_all = tally(True, "auto"), tally(False, "auto")
    h_p, h_all = tally(True, "hand"), tally(False, "hand")
    f_p, f_all = tally(True, "full_check"), tally(False, "full_check")
    overrides = [c for c in calls.values() if c["item"] != "extra" and c["auto"] != c["hand"]]
    hits_hand = [c for c in calls.values() if c["item"] != "extra" and c["hand"] == "hit"]

    L = []
    w = L.append
    w("# S4: PREREG hand-check of the Kafka review figure\n")
    w("Rule: `research/decoy/PREREG.md`. Automatic scoring: `research/decoy/data/scored.jsonl`. Helper that re-anchors "
      "every comment onto B's final file: `data-pipeline/scripts/s4_anchor.py` (output `handcheck/anchors.md`, "
      "`anchors.jsonl`). Tally: `data-pipeline/scripts/s4_tally.py` (this file, `handcheck_calls.json`).\n")
    w("**Hand-check standard (anchoring only, as PREREG says):** take the line the review comment was attached to, follow "
      "that code through later PR revisions and edits (by text, not by the revision's line number), and find it in the "
      "file as B committed it. Hit if it, or the comment's multi-line span, is within ±3 lines of a broken line. Any "
      "non-author comment counts, nits included; the rule is not reinterpreted. The hand call overrides the automatic "
      "call.\n")
    w("## Result\n")
    w("| Set | Automatic (RESULT.md) | After PREREG hand-check (all hits + 10 seeded misses) | After checking every row (extra, not PREREG) |")
    w("|---|---|---|---|")
    w(f"| **Primary (≤150 lines, approved)** | {fmt(*a_p)} | {fmt(*h_p)} | {fmt(*f_p)} |")
    w(f"| All sizes, approved | {fmt(*a_all)} | {fmt(*h_all)} | {fmt(*f_all)} |")
    w("")
    w(f"Headline after the pre-registered hand-check: \"Apache Kafka reviewers approved {h_p[0]} of {h_p[1]} changes that "
      f"later needed a bug fix without a comment on the lines that broke.\" M = {h_p[1]} ≥ 20, so it may lead.\n")
    w(f"Overrides (PREREG items): **{len(overrides)}** — " + "; ".join(
        f"#{c['pr']} {c['auto']}→{c['hand']}{'' if c['approved'] else ' (not approved, outside every denominator)'}"
        for c in overrides) + ".\n")
    w("**The seeded sample found a miss that was really a hit (#14746: comment on an older, force-pushed revision, 20 "
      "lines away by number, on the same statement by code).** That failure mode can hit any miss, so every other row "
      f"was re-anchored too (last column). It turned up {sum(1 for c in calls.values() if c['pr'] in EXTRA and c['primary'] and c['approved'])} "
      f"more primary hits (#12828, #9984) and {sum(1 for c in calls.values() if c['pr'] in EXTRA and not c['primary'])} "
      "outside the primary set (#15048, #11284). The primary set is now fully checked: every non-author thread in "
      "the broken files of all 39 approved primary PRs was placed in B (none left unplaced). "
      "Outside the primary set, threads in 11 approved misses could not be placed automatically (code rewritten before "
      "merge) and were not hand-placed: #11780, #13465, #9401, #12561, #13561, #12965, #14881, #14557, #14937, #13562, "
      "#14083. The all-sizes column on the right is therefore an upper bound on misses.\n")
    w(f"**Recommendation:** the pre-registered figure is {h_p[0]} of {h_p[1]}. The fully checked figure is {f_p[0]} of "
      f"{f_p[1]}, and a reader re-checking every PR would get that one. Lead with **{f_p[0]} of {f_p[1]}** and log the "
      "extra check as a deviation in RESULT.md (it only lowers the number). Either way M ≥ 20 and S4 passes.\n")
    ab = [c for c in hits_hand if c["approved"] and c["primary"]]
    ab_all = [c for c in hits_hand if c["approved"]]
    cnt = lambda xs, v: sum(1 for c in xs if c["about_bug"] == v)
    w("## Were the hits about the bug? (NOT pre-registered; colour only)\n")
    w(f"One reader's opinion of whether the hit comment pointed at the defect the later fix F changed. Primary hand hits "
      f"({len(ab)}): Yes {cnt(ab, 'Yes')}, Partly {cnt(ab, 'Partly')}, No {cnt(ab, 'No')}. All approved hand hits "
      f"({len(ab_all)}): Yes {cnt(ab_all, 'Yes')}, Partly {cnt(ab_all, 'Partly')}, No {cnt(ab_all, 'No')}. "
      "Extra-check hits: #12828 Yes, #9984 Yes, #15048 No, #11284 No. 'Partly' = the comment raised a neighbouring "
      "concern in the same code but not the failure F fixed. This does not change any count.\n")
    w("## Items\n")
    w("| PR | Key | Set | Approved | Item | Auto | Hand | Reason | About the bug? (not prereg) |")
    w("|---|---|---|---|---|---|---|---|---|")
    order = sorted(calls.values(), key=lambda c: ({"hit": 0, "seeded_miss": 1, "extra": 2}[c["item"]],
                                                  not c["primary"], c["pr"]))
    for c in order:
        if c["item"] == "extra" and c["pr"] not in EXTRA:
            continue
        hand = c["hand"] if c["item"] != "extra" else c["full_check"]
        reason = c["reason"] if c["item"] != "extra" else c["full_reason"]
        about = c["about_bug"] if c["item"] != "extra" else c["full_about"]
        flag = " **OVERRIDE**" if c["auto"] != hand else ""
        w(f"| [#{c['pr']}](https://github.com/apache/kafka/pull/{c['pr']}) | {c['key']} | "
          f"{'primary' if c['primary'] else 'all-sizes'} | {'yes' if c['approved'] else 'no'} | "
          f"{c['item'].replace('_', ' ')} | {c['auto']} | {hand}{flag} | {reason} | {about or ''} |")
    w("")
    w("Rows of type *extra* are outside the PREREG sample (found by re-anchoring every row); they feed only the last "
      "column of the result table.")
    open(os.path.join(DP, "handcheck", "HANDCHECK.md"), "w").write("\n".join(L) + "\n")
    print("auto", a_p, a_all, "hand", h_p, h_all, "full", f_p, f_all, "overrides", [(c['pr'], c['auto'], c['hand']) for c in overrides])


if __name__ == "__main__":
    main()
