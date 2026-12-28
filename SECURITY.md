# Security

This repo holds instructions and code that a coding agent runs with your
permissions. A skill is text the agent follows. A mod is TypeScript that runs
inside Claude Code or pi. A skill or mod that makes the agent read, change,
run, or send more than its own docs say counts as a security issue.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting: open the Security tab of this
repository and choose "Report a vulnerability". That keeps the details out of
the public issue list until a fix is on main.

Include the skill or mod, the commit you run, the agent and its version, and
steps to reproduce.

## What to expect

This is a one-person project. Reports get an acknowledgement within a week.
There are no releases: a fix lands on main, and for a mod it raises the
version in that mod's `plugin.json`.

## Supported versions

Only the current main gets fixes.
