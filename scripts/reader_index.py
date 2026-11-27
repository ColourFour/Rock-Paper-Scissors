"""Omit fields repeated in the public shard when its identity contract proves them."""

import re


def compact(row, family):
    paper = row["paper"]
    component, season, year = re.fullmatch(
        r"(\d+)(spring|summer|autumn)(\d{2})", paper
    ).groups()
    session = {"spring": "m", "summer": "s", "autumn": "w"}[season]
    number = f"q{row['n']:02}"
    prefix = f"{family}/{paper}/"
    expected = {
        "id": f"caie-9709-20{year}-{session}-{component}-{number}",
        "legacy": f"{paper}_{number}",
        "questionImage": prefix + f"questions/{number}.png",
        "schemeImage": prefix + f"mark_scheme/{number}.png",
    }
    # Keep any exception literally, including held schemes (null).
    result = {k: v for k, v in row.items() if k not in expected or v != expected[k]}
    for k in (
        "coPrincipalSkills",
        "provisionalSkills",
        "supportingSkills",
        "subtopics",
    ):
        if not result.get(k):
            result.pop(k, None)
    for k in ("topicReview", "hasText", "hasSchemeText"):
        if not result.get(k):
            result.pop(k, None)
    result.pop("schemeStatus")
    if row["coverage"] == list(row["placements"]):
        result.pop("coverage")
    return result
