"""Warm data/gh cache in parallel (same gh() as score_reviews.py)."""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib.util
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "score_reviews.py")).read().split("out = open")[0]
ns = {"__file__": os.path.join(os.path.dirname(os.path.abspath(__file__)), "score_reviews.py")}; exec(src, ns)
D = ns["D"]
prs = [json.loads(l)["pr"] for l in open(os.path.join(D, "selected.jsonl"))]
paths = [p for n in prs for p in (f"repos/apache/kafka/pulls/{n}", f"repos/apache/kafka/pulls/{n}/reviews", f"repos/apache/kafka/pulls/{n}/comments")]
with ThreadPoolExecutor(8) as ex:
    list(ex.map(ns["gh"], paths))
print("prefetched", len(paths))
