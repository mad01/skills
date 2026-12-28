"""Checks each recipes/*/recipe.toml: it parses as TOML, and every dotfiles
source in it is a folder in this repo.

    python3 .github/scripts/recipes.py
"""

import pathlib
import sys
import tomllib

ROOT = pathlib.Path(__file__).resolve().parents[2]


def problems(recipe: pathlib.Path) -> list[str]:
    try:
        data = tomllib.loads(recipe.read_text())
    except (OSError, tomllib.TOMLDecodeError) as e:
        return [f"cannot be read: {e}"]
    items = data.get("dotfiles", {})
    if not items:
        return ["has no dotfiles item"]
    found = []
    for key, item in items.items():
        source = item.get("source")
        if not source or not (recipe.parent / source).is_dir():
            found.append(f"dotfiles.{key}: source {source!r} is not a folder")
    return found


def main() -> int:
    dirs = sorted(p for p in (ROOT / "recipes").iterdir() if p.is_dir())
    failed = False
    for d in dirs:
        recipe = d / "recipe.toml"
        rel = recipe.relative_to(ROOT)
        for problem in problems(recipe):
            failed = True
            print(f"::error file={rel}::{rel} {problem}")
    if not dirs:
        failed = True
        print("::error::no recipes found")
    if not failed:
        print(f"recipes: {len(dirs)} parse, every source folder exists")
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
