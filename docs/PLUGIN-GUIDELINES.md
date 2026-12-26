# Plugin guidelines

## What belongs in one plugin

Parts belong together when they have the same owner, serve the same scenario and must be released together. For every file you should be able to say who owns it, who uses it and why it ships with the rest.

- A part that is useful on its own gets its own plugin (`research-tools`, `architecture-review`).
- A skill used by several plugins lives once, in `engineering-paved-path`.
- No skill "just in case": each needs a named consumer. Every description costs context in every session.
- MCP servers and other parts that need the network or credentials go into a separate, optional plugin.

## Manifest

- Required here: `name`, `version`, `description`, `author`, `license`. `claude plugin validate --strict` fails without a description or author.
- `plugin.json` is the only place for `version` and `dependencies`. The marketplace entry has `name`, `source`, `description`.
- Give dependencies a range such as `^1.0.0`.

## Independent of the repository

A plugin knows nothing about the project it runs in.

- Read the instructions that exist (`CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, architecture docs) and accept that some are missing.
- Take paths, base refs and commands as input, or find them and name the source. Never invent a command.
- The project's rules win over the plugin's.
- Say what happens when something is missing: no test command, no architecture docs, no Git.

## References

- Agents and skills: full name, `plugin:component`, also within the same plugin.
- A script of a skill: `${CLAUDE_SKILL_DIR}/scripts/…`. A file of the plugin in a hook: `${CLAUDE_PLUGIN_ROOT}/…`.
- Other files: relative links. A path that leaves the plugin folder does not exist after installation.

## Agents

- List `tools` explicitly and give the smallest set. Omitting the field grants everything.
- `permissionMode`, `hooks` and `mcpServers` are ignored in agents of a plugin. Do not write them.
- An agent cannot ask the user. If it needs a decision, it stops and says what is missing. Work that needs questions is a skill in the main session.
- Do not repeat a skill's text in an agent. Load the skill.

## Skills

- The description says when to use it and when not to. A broad one starts the skill on unrelated requests.
- `allowed-tools` only skips prompts. It does not limit anything, so do not describe it as a restriction, and never list plain `Bash` in a reference skill.
- A skill that changes a lot or costs a lot gets `disable-model-invocation: true`.
- Keep `SKILL.md` short and move details to `references/`.

## Hooks

- A hook runs in every project where the plugin is enabled. Leave early when there is nothing to do, and never block by accident.
- Use the exec form (`command` and `args`) so that paths with spaces work on every system.
- Do not depend on tools a user may not have, such as `jq`.
- Write no prompts, code or absolute paths to files, and describe the hook in the README.

## Evals

- A case checks behaviour a user would notice. Prefer graders without a model (`regex`, `tool_used`, `file_exists`).
- Add a negative case: a similar request on which the plugin must stay silent.
- Do not claim a result for a case that was not run.
