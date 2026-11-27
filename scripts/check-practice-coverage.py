"""Inventory active questions, verified presentations, held schemes and reviewed parts."""

from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re

SITE = Path(__file__).resolve().parents[1]
DATA = SITE / "data/practice-v1"


def read(entry):
    raw = (DATA / entry["file"]).read_bytes()
    if sha256(raw).hexdigest() != entry["sha256"]:
        raise ValueError(f"Stale digest: {entry['file']}")
    return json.loads(raw)


def coverage():
    totals = Counter()
    families = {}
    records = {}
    manifest = json.loads((DATA / "manifest.json").read_bytes())
    for family, entry in manifest["families"].items():
        d = read(entry)
        papers = {k: read(v) for k, v in d["details"].items()}
        counts = Counter()
        for r in d["rows"]:
            uid = r["id"]
            if uid in records:
                raise ValueError(f"Duplicate identity: {uid}")
            for field in ("questionImage", "schemeImage"):
                if r[field] and not (SITE / "data/step-3" / r[field]).is_file():
                    raise ValueError(f"Missing {field} for {uid}")
            x = papers.get(r["paper"], {}).get(uid, {})
            mode = "originalScan"
            if r["hasText"]:
                if x["status"] != "verified_transcription":
                    raise ValueError(f"Unreviewed text: {uid}")
                if sum(map(int, re.findall(r"\[(\d+)\]", x["text"]))) != r["marks"]:
                    raise ValueError(f"Printed mark totals changed: {uid}")
                mode = "textOnly"
                if figure := x.get("figure"):
                    mode = (
                        "textAndTable"
                        if r["legacy"] == "62autumn16_q05"
                        else "textAndDiagram"
                    )
                    if not (DATA / figure["file"]).is_file():
                        raise ValueError(f"Missing figure: {uid}")
                elif x["visual"]:
                    mode = "textAndOriginalScan"
            parts = [k for k, v in x.get("rubric", {}).items() if v["checker"]]
            counts.update(
                {
                    "questions": 1,
                    mode: 1,
                    "verifiedText": int(r["hasText"]),
                    "gradedQuestions": bool(parts),
                    "gradedParts": len(parts),
                    "schemeAvailable": bool(r["schemeImage"]),
                    "courseUnrated": r["courseScore"] is None,
                    "primaryPacketUnrated": r["packetRank"] is None,
                }
            )
            records[uid] = {
                "display": mode,
                "scheme": r["schemeStatus"],
                "gradedParts": parts,
            }
        families[family] = counts
        totals.update(counts)
    return {"totals": totals, "families": families, "questions": records}


if __name__ == "__main__":
    print(json.dumps(coverage(), indent=2))
