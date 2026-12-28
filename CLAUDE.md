# skills

Agent skills and Claude Code mods. Each one is a plugin in the marketplace `skills`. This repo is public.

## Layout

```
skills/<name>/      one agent skill: SKILL.md, and any files it links
mods/<name>/        one Claude Code mod, a complete plugin; read mods/CLAUDE.md first
mods/package.json   the pi package that loads every mods/*/pi/index.ts
recipes/<skill>/    the ralph recipe that links the skill on a machine
.claude-plugin/     marketplace.json, one entry per skill and per mod
docs/adr/           decision records
.github/scripts/    the CI checks, each runs locally
llms.txt            index of the docs for agents
```

The paths are the ones the files had in [thismoon](https://github.com/mad01/thismoon), where they were written, so `git log` follows them back. Installed plugins and recipes read these paths too. Don't move them.

## Versions

There are no releases and no tags, and nothing reads one. A merge to main is the deploy.

- A mod's version lives in its `plugin.json`. Raise it in every pull request that changes the mod's `hooks/`, `lib/`, `pi/` or `types/`.
- A skill has no version in the marketplace. Don't add one.

## Add a skill

1. Write `skills/<name>/SKILL.md`. The frontmatter `name` is the folder name.
2. Add the marketplace entry in this exact shape, with no `strict` and no `version`, and put no `plugin.json` in the skill folder:

   ```json
   { "name": "<name>", "source": "./skills", "skills": ["./<name>"], "description": "..." }
   ```

3. Add `recipes/<name>/recipe.toml`, copied from another skill's recipe with the name changed.
4. Add a line to `llms.txt` and a row to the table in `README.md`.

A skill works without any mod. It names no private path, host or tool.

## Add a mod

1. Read `mods/CLAUDE.md`, docs/adr/0021 and docs/adr/0023.
2. Build the plugin in `mods/<name>/`, with a README and tests.
3. Add the marketplace entry with `"source": "./mods/<name>"`.
4. Add a line to `llms.txt` and a row to the table in `README.md`.

## Checks

Run these from the repo root before you push. CI runs all but the last three, and its `ci-ok` job passes only when every other job does.

```bash
bash .github/scripts/manifests.sh                 # manifests parse, every skill and mod is listed
node .github/scripts/mods-skipped-events.mjs      # no mod hooks an event Claude Code skips
node --test mods/*/test/*.test.mjs                # needs node 23.6 or later
python3 .github/scripts/recipes.py                # needs python 3.11 or later
node .github/scripts/docs.mjs                     # llms.txt is complete, record pointers resolve
bash .github/scripts/mod-versions.sh origin/main  # reads commits, so commit first
claude plugin validate --strict .                 # the CI runner has no claude CLI
claude plugin test mods/<name>                    # event tests of a mod you changed
actionlint                                        # after a workflow change
```

A workflow uses GitHub-owned actions only, each pinned to a full commit SHA with the version in a comment.

## Decision records

The reason for a design decision is written once, in `docs/adr/NNNN-slug.md`. Code, docs and this file point at a record as `docs/adr/NNNN`. A record in another repo is its repo name and then `ADR-NNNN`. The numbers here have gaps, because the records kept the numbers they had in thismoon.

- Before you change code, open the record behind any pointer near it, and check `docs/adr/` for records whose Scope names the folder.
- A change that goes against a record stops for a question. A change that extends or refines a decision amends its record in the same pull request.
- Most changes need no record and no pointer.
- `node .github/scripts/docs.mjs` fails on a pointer with no record and on an accepted record with no pointer.

## Public repo

No employer name, internal tool, internal host, ticket id or private repo name in any file, commit or pull request.
