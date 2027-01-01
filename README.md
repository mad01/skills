# skills

![skills: agent skills and Claude Code mods. A hand-drawn style octopus holds a different tool in each of its eight arms.](docs/banner.png)

Agent skills and Claude Code mods. Each one installs on its own as a plugin: the skills in Claude Code and Codex, the mods in Claude Code only. The skills also work as plain skill folders in both.

## Skills

A skill is a folder with a `SKILL.md` that the agent loads when a task matches its description.

| Skill | What it does |
|---|---|
| [decision-records](skills/decision-records/SKILL.md) | Records a design decision once in `docs/adr/` and points at it from the code. |
| [golang-pro](skills/golang-pro/SKILL.md) | Go concurrency, generics, profiling and gRPC. Vendored from [jeffallan/claude-skills](https://github.com/jeffallan/claude-skills) under its own [MIT license](skills/golang-pro/LICENSE). |
| [golang-style](skills/golang-style/SKILL.md) | Writes and reviews Go: naming, package layout, error handling, and HTTP, CLI and store patterns. |
| [handoff](skills/handoff/SKILL.md) | Writes a document the next session can continue the work from. |
| [loom](skills/loom/SKILL.md) | Runs several agent sessions on one repo, each in its own git worktree, with one session that lands the branches in order. |

## Mods

A mod is a plugin whose hooks run inside Claude Code. It adds to the interface, and no skill needs one.

| Mod | What it does |
|---|---|
| [ask-box](mods/ask-box/README.md) | Draws an `ask` block in a reply as a purple box, so the question stands out. |
| [loom-pane](mods/loom-pane/README.md) | Shows the session's loom role in the status line and keeps a session inside its own worktree. |
| [panel-policy](mods/panel-policy/README.md) | Runs review subagents on the review model and counts the agents a turn starts. |
| [session-band](mods/session-band/README.md) | Counts the tool calls that [belt](https://github.com/mad01/belt) denied this session. |
| [status-table](mods/status-table/README.md) | Draws a `status` block in a reply as a table with a mark and a color per row. |

## Install

Use one way per skill on a machine. A skill installed two ways is listed twice.

### As Claude Code plugins

This works for skills and mods. Add the marketplace once, then install what you want by name:

```
/plugin marketplace add mad01/skills
/plugin install golang-style@skills
/plugin install status-table@skills
```

### As Codex plugins

This works for skills only. Codex reads the same marketplace, so add it once, then install what you want by name:

```bash
codex plugin marketplace add mad01/skills
codex plugin add golang-style@skills
```

Codex lists the mods too, but they are built for Claude Code. Don't install them in Codex.

### As plain skills

This works for skills only. Clone the repo and link a skill folder into the directory your agent reads:

```bash
git clone https://github.com/mad01/skills.git
mkdir -p ~/.claude/skills
ln -s "$PWD/skills/skills/loom" ~/.claude/skills/loom
```

Codex reads `~/.agents/skills` instead.

### As a ralph recipe source

[ralph](https://github.com/mad01/ralph) is a dotfiles manager. Add this repo as a recipe source in its config:

```toml
[[recipe_sources]]
name = "skills"
url = "https://github.com/mad01/skills.git"
ref = "main"
update = true
```

`ralph up` clones the repo to `~/.config/ralph/sources/skills` and links all five skills for Claude Code and Codex. To leave one out:

```toml
[recipes_config.overrides."skills/loom"]
enable = false
```

The recipes link skills only. Mods still come from the plugin marketplace in Claude Code.

## Contributing

[CLAUDE.md](CLAUDE.md) has the layout, the rules for adding a skill or a mod, and the checks. Report a security issue as [SECURITY.md](SECURITY.md) describes.

## License

[MIT](LICENSE). golang-pro carries its own MIT notice.
