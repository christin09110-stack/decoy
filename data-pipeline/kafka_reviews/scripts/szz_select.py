"""Steps 1-5 of PREREG.md: select bug-introducing commits B from KAFKA Bug fix commits F (strict SZZ).
Usage: python3 szz_select.py <bare-repo> <jira-bug-json...>  -> writes data/selected.jsonl, data/excluded.tsv
The rule itself is data-pipeline/scripts/decoy_rule.py (szz_select), shared with `pnpm decoy-library`."""
import dataclasses, json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
from decoy_rule import KAFKA, Repo, szz_select  # noqa: E402

REPO = sys.argv[1]
OUT = os.environ.get("SZZ_OUT", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data"))
os.makedirs(OUT, exist_ok=True)
bugs = set()
for p in sys.argv[2:]:
    for i in json.load(open(p))["issues"]:
        bugs.add(i["key"])
_, stats, _ = szz_select(Repo(REPO, dataclasses.replace(KAFKA, bug_keys=bugs)), OUT)
print(stats)
