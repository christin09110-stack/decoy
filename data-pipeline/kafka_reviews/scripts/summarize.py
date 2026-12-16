"""Summarise data/scored.jsonl per PREREG.md. Prints counts, Wilson CIs, and dumps hits + 10 seeded misses for hand-check."""
import json, math, os, random
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
rs = [json.loads(l) for l in open(os.path.join(D, "scored.jsonl"))]
def wilson(k, n, z=1.96):
    if n == 0: return (0, 0)
    p = k / n; d = 1 + z*z/n; c = p + z*z/(2*n); h = z*math.sqrt(p*(1-p)/n + z*z/(4*n*n))
    return (round(100*(c-h)/d, 1), round(100*(c+h)/d, 1))
ok = [r for r in rs if r["status"] == "ok"]
out = {"selected": len(rs), "pr_fetched": len(ok)}
for name, grp in (("primary_le150", [r for r in ok if r["primary"]]), ("all_sizes", ok)):
    merged = grp; appr = [r for r in grp if r["approved"]]
    miss_a = [r for r in appr if not r["hit"]]; miss_m = [r for r in merged if not r["hit"]]
    out[name] = {"merged": len(merged), "missed_of_merged": len(miss_m), "approved": len(appr),
                 "missed_of_approved": len(miss_a), "pct_missed_of_approved": round(100*len(miss_a)/len(appr), 1) if appr else None,
                 "wilson95_approved": wilson(len(miss_a), len(appr)),
                 "approved_zero_inline_nonauthor": sum(1 for r in appr if r["n_inline_nonauthor"] == 0),
                 "approved_zero_inline_in_broken_files": sum(1 for r in appr if r["n_inline_nonauthor_in_broken_files"] == 0)}
json.dump(out, open(os.path.join(D, "summary.json"), "w"), indent=1)
print(json.dumps(out, indent=1))
hits = [r for r in ok if r["hit"]]
prim_miss = [r for r in ok if not r["hit"] and r["primary"] and r["approved"]]
random.seed(20261215)
sample = random.sample(prim_miss, min(10, len(prim_miss)))
with open(os.path.join(D, "handcheck.md"), "w") as f:
    f.write("# Hand-check sheet\n\n## Automatic hits\n\n")
    for r in hits:
        f.write(f"### PR #{r['pr']} ({r['key']}, B {r['B'][:10]})\nbroken: {[(b['path_in_B'], b['orig_line'], b['text'].strip()) for b in r['broken']]}\n")
        for h in r["hits"]:
            f.write(f"- {h['user']} {h['path']} {h['span']} near line {h['broken_line']}: {h['body']!r}\n")
        f.write("\n")
    f.write("## Seeded misses (seed 20261215)\n\n")
    for r in sample:
        f.write(f"### PR #{r['pr']} ({r['key']}) https://github.com/apache/kafka/pull/{r['pr']} fix {r['F'][:10]}\nbroken: {[(b['path_in_B'], b['orig_line'], b['text'].strip()) for b in r['broken']]}\ninline non-author comments: {r['n_inline_nonauthor']}\n\n")
print("hits", len(hits), "sampled misses", len(sample))
