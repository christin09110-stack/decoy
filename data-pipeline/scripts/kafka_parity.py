"""Parity check: `pnpm decoy-library` with the Kafka profile reproduces Kafka's frozen library.

    python3 data-pipeline/scripts/kafka_parity.py <out-dir>

Runs repo_library.py on data-pipeline/raw/kafka.git with the inputs the frozen run used (the Jira bug-key exports,
the review approvals from scored.jsonl, the hand check) and compares every rule output byte for byte with the files
the Kafka scripts wrote, then the drill set item by item. Prints one line per file and exits non-zero on a mismatch.
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
RES = os.path.join(os.path.dirname(ROOT), "research", "decoy", "data")
sys.path.insert(0, HERE)
import repo_library  # noqa: E402


def same(a, b):
    return open(a, "rb").read() == open(b, "rb").read()


def main(out):
    repo_library.main(["--repo", os.path.join(ROOT, "data-pipeline", "raw", "kafka.git"), "--profile", "kafka",
                       "--name", "Apache Kafka (parity run)", "--out", out,
                       *sum((["--bug-keys", os.path.join(RES, f"jira_bugs_{n}.json")] for n in (0, 1000, 2000)), []),
                       "--approvals", os.path.join(RES, "scored.jsonl"),
                       "--hand-check", os.path.join(ROOT, "data-pipeline", "library", "hand_check.json")])
    work, lib = os.path.join(out, "work"), os.path.join(ROOT, "data-pipeline", "library")
    checks = [(f, os.path.join(RES, f)) for f in ("selected.jsonl", "excluded.tsv", "select_stats.json")]
    checks += [(f, os.path.join(lib, f)) for f in ("decoy_candidates.json", "decoys.json", "controls.json", "controls_progress.jsonl")]
    ok = True
    for f, ref in checks:
        s = same(os.path.join(work, f), ref)
        ok &= s
        print(f"{'identical' if s else 'DIFFERENT'}  {f}  (vs {os.path.relpath(ref, os.path.dirname(ROOT))})")
    new = json.load(open(os.path.join(out, "drill_set.json")))
    old = json.load(open(os.path.join(ROOT, "packages", "core", "library", "drill_set.json")))
    ni, oi = {i["item_id"]: i for i in new["items"]}, {i["item_id"]: i for i in old["items"]}
    print(f"{'identical' if set(ni) == set(oi) else 'DIFFERENT'}  drill_set item ids ({len(oi)})")
    print(f"{'identical' if new['batches'] == old['batches'] else 'DIFFERENT'}  drill_set batches ({len(old['batches'])})")
    ok &= set(ni) == set(oi) and new["batches"] == old["batches"]
    fields = {}
    for k in oi:
        for f in set(oi[k]) | set(ni.get(k, {})):
            if oi[k].get(f) != ni.get(k, {}).get(f):
                fields[f] = fields.get(f, 0) + 1
    print("item fields that differ (items):", json.dumps(fields, sort_keys=True))
    return ok


if __name__ == "__main__":
    sys.exit(0 if main(os.path.abspath(sys.argv[1])) else 1)
