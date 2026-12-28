#!/usr/bin/env bash
# Checks the plugin manifests without the claude CLI, which the CI runner
# does not have:
#
#   - every manifest is valid JSON
#   - marketplace.json has exactly one entry per mods/* and skills/* folder,
#     and each entry points at its own folder
#   - each skill has a SKILL.md whose frontmatter name is the folder name,
#     and each mod's plugin.json carries the folder name
#
#   bash .github/scripts/manifests.sh
set -euo pipefail
cd "$(dirname "$0")/../.."

market=.claude-plugin/marketplace.json
fail=0
err() {
  echo "::error file=$1::$2"
  fail=1
}

for f in "$market" mods/package.json mods/*/.claude-plugin/plugin.json mods/*/hooks/hooks.json; do
  jq -e . "$f" > /dev/null || err "$f" "$f is missing or is not valid JSON"
done
[ "$fail" -eq 0 ] || exit 1

# One line per plugin: its name, then the folder its content comes from. A
# skill entry has source ./skills and one path in .skills; a mod entry has
# its folder as the source.
listed=$(jq -r '.plugins[] | "\(.name) \(.source)\(if .skills then "/" + (.skills | join(",") | ltrimstr("./")) else "" end)"' "$market" | sort)
expected=$(for dir in mods/*/ skills/*/; do
  dir=${dir%/}
  echo "${dir##*/} ./$dir"
done | sort)
if ! diff <(echo "$listed") <(echo "$expected"); then
  err "$market" "$market is out of sync with mods/* and skills/* (< listed, > expected)"
fi

for dir in mods/*/; do
  dir=${dir%/}
  f=$dir/.claude-plugin/plugin.json
  name=$(jq -r .name "$f")
  [ "$name" = "${dir##*/}" ] || err "$f" "$f names '$name', the folder is '${dir##*/}'"
done

for dir in skills/*/; do
  dir=${dir%/}
  f=$dir/SKILL.md
  if [ ! -f "$f" ]; then
    err "$market" "$f does not exist"
    continue
  fi
  name=$(awk '/^---$/ { if (++n == 2) exit; next } n == 1 && sub(/^name: */, "") { print; exit }' "$f")
  [ "$name" = "${dir##*/}" ] || err "$f" "$f has name '$name', the folder is '${dir##*/}'"
done

[ "$fail" -eq 0 ] && echo "manifests: $(echo "$expected" | wc -l | tr -d ' ') plugins, all listed"
exit "$fail"
