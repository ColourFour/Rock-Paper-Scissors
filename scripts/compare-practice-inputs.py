"""Compare the active selection with the standards audit and the phase-one inventory."""

import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DATA = "data/practice-v1/"
AUDIT = "ec4f1fe89ba4afc14c08383d02ea8dd33e2447d7"


def snapshot(read):
    manifest = read(DATA + "manifest.json")
    return {
        q["legacy"]: q
        for e in manifest["families"].values()
        for q in read(DATA + e["file"])["rows"]
    }


def compare(phase, catalog, site_audit):
    prior = snapshot(
        lambda f: json.loads(
            subprocess.check_output(["git", "-C", ROOT, "show", AUDIT + ":" + f])
        )
    )
    new = snapshot(lambda f: json.loads((ROOT / f).read_bytes()))
    phase_ids = {p.name.removesuffix("-q.webp") for p in phase.glob("p*/*-q.webp")}
    same = (
        "id",
        "marks",
        "questionImage",
        "schemeImage",
        "schemeStatus",
        "placements",
        "stars",
        "wholeQuestionStars",
    )
    for key, old in prior.items():
        assert all(new[key][k] == old[k] for k in same), key
        assert not old["hasText"] or new[key]["hasText"], key
    disp = json.loads(site_audit.read_bytes())["disposition_by_id"]
    holds = Counter()
    unmapped = phase_ids - new.keys()
    manifest = json.loads((catalog / "manifest.json").read_bytes())
    for ref in manifest["papers"].values():
        raw = (catalog / ref["file"]).read_bytes()
        assert sha256(raw).hexdigest() == ref["sha256"]
        for r in json.loads(raw):
            season = {"m": "spring", "w": "autumn", "s": "summer"}[r["session"][0]]
            key = f"{r['component']}{season}{str(r['year'])[-2:]}_q{r['question']:02}"
            if key in unmapped:
                holds[disp[r["id"]]] += 1
    assert sum(holds.values()) == len(unmapped)
    return {
        "standards": len(prior),
        "phaseOne": len(phase_ids),
        "overlapBefore": len(phase_ids & prior.keys()),
        "candidate": len(new),
        "restored": sorted(new.keys() - prior.keys()),
        "phaseOnlyOutsideCandidate": holds,
        "unchangedAcrossPriorIds": same,
        "lostVerifiedTranscripts": 0,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("phase", "catalog", "audit"):
        parser.add_argument("--" + name, required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(compare(args.phase, args.catalog, args.audit), indent=2))
