"""Bind the small, source-read pilot to the active public catalogue."""

from hashlib import sha256
from io import BytesIO
import re

from PIL import Image


def require_digest(path, expected):
    if sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f"Reviewed asset changed: {path}")


def bind(review, rec, old, hashes, root):
    if review["uid"] != rec["id"] or review["siteScan"] != hashes[0]:
        raise ValueError(f"Stale presentation review for {rec['id']}")
    if "source" in review:
        for kind, obj in (("question", rec), ("scheme", rec["scheme"])):
            if review["source"][kind] != [
                obj["source_pdf"],
                obj["source_pdf_sha256"],
                obj["pages"],
                obj["asset"]["sha256"],
            ]:
                raise ValueError(f"Changed {kind} evidence for {rec['id']}")
    if review.get("siteScheme") and review["siteScheme"] != hashes[1]:
        raise ValueError(f"Changed published scheme for {rec['id']}")
    if "phasePair" not in review:
        return old, hashes
    # Only the two explicitly adjudicated pairs can replace ambiguous legacy pixels.
    old = old.copy()
    for suffix, field in (
        ("q", "question_image_path"),
        ("ms", "mark_scheme_image_path"),
    ):
        path = (
            f"{old['paper_family']}/{old['paper']}/{old['question_id']}-{suffix}.webp"
        )
        require_digest(root / path, review["phasePair"][suffix])
        old[field] = path
    return old, tuple(review["source"][k][3] for k in ("question", "scheme"))


def apply(review, old, row, detail, root, out, save, check):
    if "blocks" in review:
        blocks = review["blocks"]
        wording = "\n".join(blocks)
        parts = []
        pos = 0
        for block in blocks:
            label = re.match(r"\((\w+)\)", block)
            if label:
                parts.append({"label": label[1], "range": [pos, pos + len(block)]})
            pos += len(block) + 1
        detail.update(
            text=wording,
            parts=parts,
            math=review.get("math", []),
            status="verified_transcription",
            visual=False,
        )
        row["hasText"] = True
    if review.get("visual") is False:
        detail["visual"] = False
    if "figure" in review:
        figure = review["figure"]
        with Image.open(root / old["question_image_path"]) as im:
            rect = [round(k * size) for k, size in zip(figure["bounds"], im.size * 2)]
            crop = im.crop(rect).convert("RGB")
            buf = BytesIO()
            crop.save(buf, "WEBP", lossless=True, method=6)
        data = buf.getvalue()
        name = f"figures/{row['legacy']}.{sha256(data).hexdigest()[:16]}.webp"
        save(out / name, data, check)
        detail.update(
            visual=True, figure={"file": name, "alt": figure["alt"], "size": crop.size}
        )
    if "rubric" in review:
        if not row["schemeImage"]:
            raise ValueError(f"Pilot needs a reviewed scheme: {row['id']}")
        detail.update(rubric=review["rubric"], citation=review["citation"])
        row["pilot"] = True
