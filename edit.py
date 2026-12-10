"""Export or apply the editable Pathology question banks."""
import argparse
import ast
import json
import re
from pathlib import Path

BANKS = Path(__file__).resolve().parent
ROOT = BANKS.parent
SCRIPT = ROOT / "dist" / "longsob-topics.js"
IMAGE_DECLARATION = re.compile(r"const IMAGE_QUIZ_GROUPS\s*=\s*(\[.*?\n\]);", re.S)


def locate(source):
    start = re.search(r"\bBANK\s*=\s*(?=\[)", source).end()
    bank, length = json.JSONDecoder().raw_decode(source[start:])
    image_match = IMAGE_DECLARATION.search(source)
    groups = ast.literal_eval(image_match[1])
    return bank, groups, (start, start + length), image_match.span(1)


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def validate(bank, groups, source):
    chapters = json.JSONDecoder().raw_decode(source.split("const CHAPTERS=", 1)[1])[0]
    allowed_chapters = {chapter[0] for chapter in chapters}
    images = json.JSONDecoder().raw_decode(source.split("IMAGES=", 1)[1])[0]
    ids = set()
    if not isinstance(bank, list) or not bank:
        raise ValueError("Pathology must be a nonempty question list.")
    for row in bank:
        name = row.get("id")
        if not isinstance(name, str) or not name.strip() or name in ids:
            raise ValueError(f"Missing or duplicate question ID: {name!r}")
        ids.add(name)
        if row.get("chapter") not in allowed_chapters or row.get("level") not in {"easy", "medium", "hard"}:
            raise ValueError(f"{name}: invalid chapter or level")
        options = row.get("options")
        if not isinstance(options, list) or not 2 <= len(options) <= 4 or any(
            not isinstance(option, str) or not option.strip() for option in options
        ) or len(set(options)) != len(options):
            raise ValueError(f"{name}: provide 2–4 different nonempty options")
        answer = row.get("answer")
        if type(answer) is not int or not 0 <= answer < len(options):
            raise ValueError(f"{name}: answer must be a zero-based option index")
        if any(not isinstance(row.get(field), str) or not row[field].strip() for field in ("q", "why", "page")):
            raise ValueError(f"{name}: q, why, and page must be nonempty strings")
        if row.get("image") and row["image"] not in images:
            raise ValueError(f"{name}: unknown slide image {row['image']!r}")

    assets = set()
    for group in groups:
        if len(group) != 4 or len({entry[1] for entry in group}) != 4:
            raise ValueError("Every image quiz group must contain four different choices.")
        for asset, label, explanation in group:
            slide = "-".join(asset.split("-")[:2])
            if (asset in assets or slide not in images or Path(asset).name != asset
                    or not (ROOT / "dist" / "image-quiz" / (asset + ".jpg")).is_file()):
                raise ValueError(f"Bad or duplicate quiz image asset: {asset!r}")
            if not label.strip() or not explanation.strip():
                raise ValueError(f"{asset}: missing label or explanation")
            assets.add(asset)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["export", "apply", "validate"])
    args = parser.parse_args()
    source = SCRIPT.read_text(encoding="utf-8")
    bank, groups, bank_span, groups_span = locate(source)
    bank_file = BANKS / "pathology.json"
    groups_file = BANKS / "pathology-image-groups.json"
    if args.mode == "export":
        write_json(bank_file, bank)
        write_json(groups_file, groups)
        return
    bank = json.loads(bank_file.read_text(encoding="utf-8"))
    groups = json.loads(groups_file.read_text(encoding="utf-8"))
    validate(bank, groups, source)
    if args.mode == "apply":
        changes = [(bank_span, json.dumps(bank, ensure_ascii=False, separators=(",", ":"))),
                   (groups_span, json.dumps(groups, ensure_ascii=False, indent=2))]
        for (start, end), data in sorted(changes, reverse=True):
            source = source[:start] + data + source[end:]
        SCRIPT.write_text(source, encoding="utf-8")
    print(f"Validated {len(bank)} Pathology questions and {sum(map(len, groups))} image prompts.")


if __name__ == "__main__":
    main()
