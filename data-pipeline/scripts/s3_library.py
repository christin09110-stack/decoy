"""S3: build the drill library exactly as data-pipeline/library/RULE.md says.

Stage 1 (`python3 s3_library.py decoys`): automatic decoy filters 1-4 -> library/decoy_candidates.json + funnel.
Stage 2 (`python3 s3_library.py controls`): reads library/hand_check.json (hand check of the candidates, filter 5),
writes decoys.json, draws controls -> controls.json, funnel.json. Progress is saved as it goes
(library/controls_progress.jsonl, raw/blame_cache/).
"""
import json, os, sys

from control_draw import HeadBlame, blame_ok as _blame_ok, draw_controls
from decoy_rule import KAFKA, Repo, decoy_filters, module_of, trivial  # noqa: F401  (module_of, trivial: re-exported)

HERE = os.path.dirname(os.path.abspath(__file__))
DP = os.path.dirname(HERE)
RES = os.path.join(DP, "..", "..", "research", "decoy", "data")
REPO = os.path.join(DP, "raw", "kafka.git")
LIB = os.environ.get("S3_LIB", os.path.join(DP, "library"))  # S3_LIB=library/alt for the non-frozen variant
CACHE = os.path.join(DP, "raw", "blame_cache")
os.makedirs(CACHE, exist_ok=True)
KREPO = Repo(REPO, KAFKA)
git, is_src, numstat, files_of, added_lines = KREPO.git, KREPO.is_src, KREPO.numstat, KREPO.files_of, KREPO.added_lines
head_blame = HeadBlame(KREPO, CACHE)


def blame_ok(sha):
    return _blame_ok(KREPO, head_blame, sha)


def stage_decoys():
    sel = [json.loads(l) for l in open(os.path.join(RES, "selected.jsonl"))]
    scored = {json.loads(l)["B"]: json.loads(l) for l in open(os.path.join(RES, "scored.jsonl"))}
    out, funnel, notadded, failed_files, basis = decoy_filters(
        KREPO, sel, approved=lambda r: scored[r["B"]].get("approved"), force_basis=os.environ.get("S3_FORCE_BASIS"))
    json.dump({"basis": basis, "candidates": out, "failed_added_check": notadded, "failed_file_count": failed_files},
              open(os.path.join(LIB, "decoy_candidates.json"), "w"), indent=1)
    json.dump(funnel, open(os.path.join(LIB, "funnel_decoys.json"), "w"), indent=1)
    print(json.dumps(funnel, indent=1))


def stage_controls():
    cand = json.load(open(os.path.join(LIB, "decoy_candidates.json")))
    basis = cand["basis"]
    hand = json.load(open(os.path.join(LIB, "hand_check.json")))
    if os.environ.get("S3_LIB"):  # variant: frozen hand calls plus the extra ones made for the variant
        hand = {**json.load(open(os.path.join(DP, "library", "hand_check.json"))), **hand}
    decoys = [c for c in cand["candidates"] if hand[str(c["pr"])]["pass"]]
    for d in decoys:
        d["hand_check"] = hand[str(d["pr"])]["note"]
    decoys.sort(key=lambda d: d["B_date"])
    json.dump([{k: v for k, v in d.items() if k != "modules"} for d in decoys],
              open(os.path.join(LIB, "decoys.json"), "w"), indent=1)

    sel_B = {json.loads(l)["B"] for l in open(os.path.join(RES, "selected.jsonl"))}
    prog = open(os.path.join(LIB, "controls_progress.jsonl"), "w")
    controls, funnel = draw_controls(KREPO, decoys, sel_B, basis, head_blame, progress=prog,
                                     log=lambda m: print(m, flush=True))
    json.dump(controls, open(os.path.join(LIB, "controls.json"), "w"), indent=1)
    json.dump(funnel, open(os.path.join(LIB, "funnel_controls.json"), "w"), indent=1)
    print(json.dumps(funnel, indent=1))


if __name__ == "__main__":
    {"decoys": stage_decoys, "controls": stage_controls}[sys.argv[1]]()
