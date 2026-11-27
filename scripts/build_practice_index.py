#!/usr/bin/env python3
"""Project the private practice catalogue onto the existing step-3 publication."""

import argparse
from collections import Counter, defaultdict
import hashlib
import json
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile

from practice_review import apply, bind
from reader_index import compact

FAMILIES = ("p1", "p3", "p4", "p5")
SEASONS = {
    "s": ("summer", "June"),
    "m": ("spring", "March"),
    "w": ("autumn", "November"),
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encode(value):
    return (
        json.dumps(value, separators=(",", ":"), ensure_ascii=False, sort_keys=True)
        + "\n"
    ).encode()


def read(path):
    return json.loads(path.read_bytes())


def save(path, data, check):
    if path.exists() and path.read_bytes() == data:
        return
    if check:
        raise ValueError(f"Stale shard or manifest: {path}")
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
    os.replace(f.name, path)


def shard(out, stem, rows, check):
    data = encode(rows)
    digest = sha(data)
    filename = f"{stem}.{digest[:16]}.json"
    save(out / filename, data, check)
    return {"file": filename, "sha256": digest, "bytes": len(data), "count": len(rows)}


def audit_holds(site):
    questions, schemes = set(), set()
    for p in (site / "reports").glob("*audit-2026-07-06.md"):
        section = ""
        for line in p.read_text().splitlines():
            if line.startswith("## "):
                section = line[3:]
            match = re.match(r"\| `(\d+(?:autumn|spring|summer)\d+_q\d+)` \|", line)
            if match and section == "Verified Mark-Scheme Issues":
                schemes.add(match[1])
            if match and (
                section == "Incidental Question-Crop Issues"
                or (
                    section == "Confirmed Findings" and "question_image_cropped" in line
                )
            ):
                questions.add(match[1])
    return questions, schemes


def asset_hash(root, row, kind):
    directory = "questions" if kind == "question" else "mark_scheme"
    stem = row["question_id"].split("_")[-1]
    path = row.get(f"{kind}_image_path")
    if not path:
        return None
    expected = f"{row['paper_family']}/{row['paper']}/{directory}/{stem}.png"
    if path != expected or not re.fullmatch(
        r"p[1345]/\d+(?:autumn|spring|summer)\d{2}/(?:questions|mark_scheme)/q\d{2}\.png",
        path,
    ):
        raise ValueError(f"Unexpected published asset path: {path}")
    file = (root / path).resolve()
    if not file.is_relative_to(root.resolve()):
        raise ValueError(f"Asset outside step-3: {path}")
    return sha(file.read_bytes())


def pdf_agrees(name, source, rec, role):
    if not name or not source:
        return False
    actual = Path(name).name
    if actual == Path(source).name:
        return True
    month = SEASONS[rec["session"][0]][1]
    label = "Question paper" if role == "qp" else "Mark Scheme"
    long_name = (
        f"9709 Mathematics {month} {rec['year']} {label} {int(rec['component'])}.pdf"
    )
    return " ".join(actual.split()).casefold() == long_name.casefold()


def project(rec, old, hashes, held, duplicates, legacy_reviews, names):
    key = old["question_id"]
    notes = old["notes"]
    if old["paper_family"] != rec["family"] or not pdf_agrees(
        notes.get("source_pdf"), rec["source_pdf"], rec, "qp"
    ):
        return None, None, "question_source_conflict"
    if key in held[0]:
        return None, None, "published_question_crop_hold"
    review = rec.get("practice_review", {})
    inspected = bool(
        review
        and hashes[0] == review["published_question_sha256"]
        and hashes[1] == review["published_scheme_sha256"]
    )
    scheme = rec["scheme"]
    same_q = hashes[0] == (rec["asset"] or {}).get("sha256")
    if hashes[0] in duplicates[0] and not (same_q or inspected):
        return None, None, "ambiguous_published_question_pixels"
    historic = legacy_reviews.get(key, {}).get("hashes") == list(hashes)
    same_scheme = hashes[1] and hashes[1] == (scheme["asset"] or {}).get("sha256")
    site_pair = (
        old.get("mark_scheme_block_ids") == scheme["block_ids"]
        and notes.get("mapping_status") == "pass"
        and notes.get("validation_status") == "pass"
    )
    if not hashes[1]:
        scheme_status = "missing_published_scheme"
    elif key in held[1]:
        scheme_status = "published_crop_issue"
    elif not pdf_agrees(
        notes.get("mark_scheme_source_pdf"), scheme["source_pdf"], rec, "ms"
    ):
        scheme_status = "source_conflict"
    elif inspected:
        scheme_status = "scan_reviewed"
    elif hashes[1] in duplicates[1]:
        scheme_status = "ambiguous_published_scheme_pixels"
    elif historic:
        scheme_status = "historical_scan_review"
    elif scheme["status"] == "identity_checked" and (same_scheme or site_pair):
        scheme_status = "identity_checked"
    else:
        scheme_status = "validation_pending"
    paired = scheme_status in {
        "scan_reviewed",
        "historical_scan_review",
        "identity_checked",
    }
    text = rec["text"]
    public_text = old.get("question_text") or ""
    text_review = rec.get("transcription_review", {})
    compared_scan = bool(
        hashes[0] and hashes[0] == text_review.get("compared_site_scan_sha256")
    )
    reusable = (
        compared_scan
        or inspected
        or same_q
        or (
            " ".join(text.split()) == " ".join(public_text.split())
            and bool(public_text)
        )
    )
    display = bool(reusable and rec["text_status"] == "verified_transcription" and text)
    # A readable source may still contain unsupported layout notation.
    remaining = text
    for expr in rec.get("math", []):
        remaining = remaining.replace(expr["source"], "")
    remaining = re.sub(r"[A-Za-z0-9]\^\{[-+]?\d+\}", "", remaining)
    if re.search(r"[\\^_{}\ufffd]|\)\s*/\s*\(", remaining):
        display = False
    details = {}
    if display:
        details.update(
            text=text,
            math=rec.get("math", []),
            parts=rec["parts"],
            visual=rec["visual_required"],
            status=rec["text_status"],
            scanNote=text_review.get("site_scan_note") if compared_scan else None,
        )
    ms_text = scheme.get("text")
    if paired and ms_text and ms_text == old.get("mark_scheme_text"):
        details["schemeText"] = ms_text
    reviewed = rec["reviewed_subtopic"] or rec["reviewed_skill"]
    candidates = sorted(
        {
            names[s]
            for m in rec["skill_mappings"]
            for s in m["primary_skill_ids"]
            if s in names and rec["candidate_filter_allowed"]
        }
    )
    facets = ([reviewed] if reviewed else []) + [
        f"Suggested · {n}" for n in candidates if n != reviewed
    ]
    taxonomy = rec.get("practice_taxonomy", {})
    topics = taxonomy.get("topics", [])
    placements = {
        t["id"]: {
            v["id"]: [p.rsplit("/", 1)[1] for p in v["part_ids"]]
            for v in t["subtopics"]
        }
        for t in topics
    }
    roles = rec.get("solution_roles", {})
    difficulty = rec["difficulty"]
    packet = rec["packet"].get("packet_difficulty", {})
    stars = (
        packet.get("stars")
        if packet.get("status") == "assessed" and difficulty["status"] == "assessed"
        else None
    )
    row = {
        "id": rec["id"],
        "legacy": key,
        "paper": old["paper"],
        "n": rec["question"],
        "topic": next(iter(placements), rec["topic"] or "unclassified"),
        "coverage": list(placements) or rec["coverage"],
        "placements": placements,
        "provisionalSkills": [
            s["id"] for t in topics for s in t["subtopics"] if s["basis"] in {"Q", "A"}
        ],
        "principalSkill": roles.get("principal"),
        "coPrincipalSkills": roles.get("co_principal", []),
        "courseScore": difficulty.get("difficulty_score") if difficulty["status"] == "assessed" else None,
        "packetRank": packet.get("rank_easiest_first") if stars else None,
        "wholeQuestionStars": difficulty.get("stars")
        if difficulty["status"] == "assessed"
        else None,
        "supportingSkills": roles.get("supporting", []),
        "taxonomyStatus": taxonomy.get("status", "source_review_required"),
        "starTopic": rec["topic"] if stars else None,
        "subtopics": facets,
        "topicReview": rec["route"].get("review_required", True),
        "marks": rec["marks"],
        "stars": stars,
        "questionImage": old["question_image_path"],
        "schemeImage": old["mark_scheme_image_path"] if paired else None,
        "schemeStatus": scheme_status,
        "hasText": display,
        "hasSchemeText": "schemeText" in details,
    }
    return row, details, "included"


def build(catalog, site, check, audit_file=None, reviews_file=None):
    reviews = read(reviews_file)["records"] if reviews_file else {}
    applied = set()
    man = read(catalog / "manifest.json")
    if man["schema"] != "exam_bank.practice_catalog.v1":
        raise ValueError("Unsupported private catalogue")
    root = site / "data/step-3"
    legacy = read(root / "question_bank.json")["questions"]
    public, hashes = {}, {}
    for row in legacy:
        key = row["question_id"]
        if key in public:
            raise ValueError(f"Duplicate legacy id: {key}")
        public[key] = row
        hashes[key] = tuple(
            asset_hash(root, row, k) for k in ("question", "mark_scheme")
        )
    duplicates = [
        {
            v
            for v, n in Counter(pair[i] for pair in hashes.values() if pair[i]).items()
            if n > 1
        }
        for i in (0, 1)
    ]
    legacy_reviews = read(site / "scripts/legacy_pair_reviews.v1.json")["records"]
    held = audit_holds(site)
    out = site / "data/practice-v1"
    report, family_rows, paper_details = Counter(), defaultdict(list), defaultdict(dict)
    subtopic_labels = defaultdict(dict)
    dispositions, scheme_statuses, used, ids = {}, {}, set(), set()
    for entry in man["papers"].values():
        data = (catalog / entry["file"]).read_bytes()
        if sha(data) != entry["sha256"]:
            raise ValueError(f"Private shard hash mismatch: {entry['file']}")
        for rec in json.loads(data):
            uid = rec["id"]
            if uid in ids:
                raise ValueError(f"Duplicate canonical id: {uid}")
            ids.add(uid)
            season = SEASONS[rec["session"][0]][0]
            key = f"{rec['component']}{season}{str(rec['year'])[-2:]}_q{rec['question']:02}"
            old = public.get(key)
            if not rec["packet"]:
                reason = "outside_current_packets"
            elif not old or not hashes[key][0]:
                reason = "no_published_question"
            else:
                review = reviews.get(key)
                pair = hashes[key]
                if review:
                    old, pair = bind(review, rec, old, pair, root)
                row, detail, reason = project(
                    rec,
                    old,
                    pair,
                    held,
                    duplicates,
                    legacy_reviews,
                    man["skill_names"],
                )
                if row:
                    if review:
                        apply(review, old, row, detail, root, out, save, check)
                        applied.add(key)
                    if key in used:
                        raise ValueError(f"Public asset claimed twice: {key}")
                    used.add(key)
                    family_rows[rec["family"]].append(row)
                    for t in rec.get("practice_taxonomy", {}).get("topics", []):
                        for sub in t["subtopics"]:
                            labels = subtopic_labels[rec["family"]]
                            if (
                                labels.setdefault(sub["id"], sub["label"])
                                != sub["label"]
                            ):
                                raise ValueError(f"Inconsistent subtopic {sub['id']}")
                    report["reviewed_multi_topic"] += len(row["placements"]) > 1
                    report["with_assigned_subtopic"] += any(row["placements"].values())
                    report["taxonomy/" + row["taxonomyStatus"]] += 1
                    if detail:
                        paper_details[old["paper"]][uid] = detail
                    scheme_statuses[uid] = row["schemeStatus"]
                    report["scheme/" + row["schemeStatus"]] += 1
                    report["available_scheme"] += bool(row["schemeImage"])
                    report["available_text"] += row["hasText"]
                    report["reviewed_subtopic"] += bool(
                        rec["reviewed_subtopic"] or rec["reviewed_skill"]
                    )
                    report["candidate_subtopic"] += any(
                        s.startswith("Suggested ·") for s in row["subtopics"]
                    )
                    report["packet_stars"] += row["stars"] is not None
            dispositions[uid] = reason
            report[reason] += 1
    if set(reviews) != applied:
        raise ValueError(f"Unapplied reviews: {set(reviews) - applied}")
    if len(ids) != man["count"]:
        raise ValueError("Private record count mismatch")
    report["legacy_rows"] = len(public)
    report["legacy_image_pairs"] = sum(bool(q and ms) for q, ms in hashes.values())
    manifest = {
        "schema": "caie.practice-site.v1",
        "board": "CAIE",
        "syllabus": "9709",
        "subject": "Mathematics",
        "families": {},
    }
    for family in FAMILIES:
        rows = sorted(family_rows[family], key=lambda r: r["id"])
        details = {}
        for paper in sorted({r["paper"] for r in rows}):
            if paper in paper_details:
                details[paper] = shard(
                    out, f"details/{paper}", paper_details[paper], check
                )
        manifest["families"][family] = shard(
            out,
            family,
            {
                "rows": rows,
                "details": details,
                "subtopicLabels": subtopic_labels[family],
            },
            check,
        )
        manifest["families"][family].update(
            count=len(rows),
            component={
                "p1": "Pure Mathematics 1",
                "p3": "Pure Mathematics 3",
                "p4": "Mechanics 1",
                "p5": "Probability & Statistics 1",
            }[family],
        )
        reader = shard(out, "reader-" + family, {
            "rows": [compact(r, family) for r in rows],
            "subtopicLabels": subtopic_labels[family],
            "details": {paper: entry["file"] for paper, entry in details.items()},
        }, check)
        page = site / family / "index.html"
        html = page.read_text()
        hint = '<link id="reader-index" rel="preload" as="fetch" crossorigin href="../data/practice-v1/' + reader["file"] + '">'
        html = re.sub(r' *<link\s+id="reader-index"[^>]+>\n', '', html)
        html = html.replace("  </head>", "    " + hint + "\n  </head>")
        save(page, html.encode(), check)
    save(out / "manifest.json", encode(manifest), check)
    if audit_file:
        save(
            audit_file,
            encode(
                {
                    "counts": report,
                    "disposition_by_id": dispositions,
                    "scheme_status_by_included_id": scheme_statuses,
                    "legacy_ids_outside_index": sorted(set(public) - used),
                }
            ),
            check,
        )
    print(json.dumps(dict(report), sort_keys=True))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, required=True)
    parser.add_argument(
        "--site", type=Path, default=Path(__file__).resolve().parents[1]
    )
    parser.add_argument("--check", action="store_true")
    parser.add_argument(
        "--audit", type=Path, help="Optional private row-level migration audit"
    )
    parser.add_argument("--reviews", type=Path, default=Path(__file__).resolve().parents[2] / "exam-bank-pipeline/data/review/canonical/practice_index/standards/practice_pilot.json")
    args = parser.parse_args()
    build(args.catalog, args.site, args.check, args.audit, args.reviews)
