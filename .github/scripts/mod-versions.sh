#!/usr/bin/env bash
# Fails when the commits since <base> change a mod's hooks/, lib/, pi/ or
# types/ and leave the version in its plugin.json as it was. That version is
# the only one a mod has. A new or a removed mod passes.
#
#   bash .github/scripts/mod-versions.sh origin/main
set -euo pipefail
cd "$(dirname "$0")/../.."

base=$(git merge-base "${1:?usage: mod-versions.sh <base commit>}" HEAD)

# The version in a mod's plugin.json at a commit, or nothing without the file.
version_at() {
  local file="mods/$2/.claude-plugin/plugin.json"
  if git cat-file -e "$1:$file" 2> /dev/null; then
    git show "$1:$file" | jq -r .version
  fi
}

changed=$(git diff --name-only --no-renames "$base" HEAD -- \
  ':(glob)mods/*/hooks/**' ':(glob)mods/*/lib/**' ':(glob)mods/*/pi/**' ':(glob)mods/*/types/**')

fail=0
for mod in $(echo "$changed" | cut -d/ -f2 | sort -u); do
  before=$(version_at "$base" "$mod")
  after=$(version_at HEAD "$mod")
  if [ -n "$after" ] && [ "$before" = "$after" ]; then
    echo "::error file=mods/$mod/.claude-plugin/plugin.json::$mod changed and its version is still $after"
    fail=1
  else
    echo "$mod: ${before:-new} -> ${after:-removed}"
  fi
done
[ "$fail" -eq 0 ] && echo "mod versions: every changed mod has a new version"
exit "$fail"
