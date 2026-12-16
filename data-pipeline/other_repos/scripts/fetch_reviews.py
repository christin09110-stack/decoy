"""Fetch the GitHub review data PREREG's outcome needs, for every selected B, into data/<project>/reviews_min.json.
Same three calls as kafka_reviews/scripts/score_reviews.py (pull, reviews, review comments), cached, reduced to the
fields the scorer reads. Usage: python3 fetch_reviews.py <PROJECT> <owner/repo>"""
import json, os, subprocess, sys

PROJECT, REPO = sys.argv[1].lower(), sys.argv[2]
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(HERE, "data", PROJECT)
RAW = os.path.join(os.path.dirname(os.path.dirname(HERE)), "data-pipeline", "raw", "other", "gh", PROJECT)
os.makedirs(RAW, exist_ok=True)


def gh(path):
    cache = os.path.join(RAW, path.replace("/", "_") + ".json")
    if os.path.exists(cache):
        return json.load(open(cache))
    many = not path.split("/")[-1].isdigit()
    args = ["gh", "api"] + (["--paginate"] if many else []) + [path + ("?per_page=100" if many else "")]
    out = subprocess.run(args, capture_output=True, text=True)
    if out.returncode != 0:
        return None
    dec, i, pages, txt = json.JSONDecoder(), 0, [], out.stdout.strip()
    while i < len(txt):
        obj, j = dec.raw_decode(txt, i)
        pages.append(obj)
        i = j
        while i < len(txt) and txt[i].isspace():
            i += 1
    data = [x for pg in pages for x in pg] if pages and isinstance(pages[0], list) else (pages[0] if pages else None)
    json.dump(data, open(cache, "w"))
    return data


out = {}
for line in open(os.path.join(D, "selected.jsonl")):
    r = json.loads(line)
    n = r["pr"]
    pr = gh(f"repos/{REPO}/pulls/{n}")
    if not pr or "user" not in pr:
        continue
    reviews = gh(f"repos/{REPO}/pulls/{n}/reviews") or []
    comments = gh(f"repos/{REPO}/pulls/{n}/comments") or []
    out[str(n)] = {
        "author": pr["user"]["login"],
        "merged": bool(pr.get("merged_at")),
        "reviews": [{"state": v.get("state"), "user": {"login": v["user"]["login"]} if v.get("user") else None} for v in reviews],
        "comments": [{**{k: c.get(k) for k in ("id", "path", "line", "original_line", "start_line", "original_start_line", "in_reply_to_id")},
                      "user": {"login": c["user"]["login"]} if c.get("user") else None} for c in comments],
    }
json.dump(out, open(os.path.join(D, "reviews_min.json"), "w"), separators=(",", ":"), sort_keys=True)
print(PROJECT, "prs fetched:", len(out))
