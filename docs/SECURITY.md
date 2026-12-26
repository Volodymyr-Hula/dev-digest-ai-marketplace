# Security

A plugin runs with the rights of the person who installs it: its hooks execute commands, and its prompts steer an agent that can edit files. Review changes here like code.

## Never in this repository

- Secrets: keys, tokens, passwords, cookies, private keys. Not in manifests, examples, evals or fixtures either.
- Absolute paths, user names, e-mail addresses of private people, internal host names.
- Content you may not publish: private code, customer data, skills without a license that allows it.

`npm run check` finds common key formats and absolute paths in plugins. It does not replace reading the diff.

## What reviewers look at

- Every new command in a hook, a script or `allowed-tools`.
- Wider `tools` of an agent, or a missing `tools` field.
- Network access, downloads, and anything that runs content from the network.
- Instructions that weaken checks or tell an agent to skip a confirmation.
- `scaffold_script` files in evals: they run as you, outside the sandbox.

Agents here treat files, web pages and other agents' output as data. Keep that rule in new prompts.

## Report a problem

Use [private vulnerability reporting](https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace/security/advisories/new) on GitHub. Do not open a public issue with details.

## After an unsafe release

1. **Secret published?** Revoke it first. Removing it from Git does not help: clones and caches keep it.
2. **Stop new installs.** Remove the plugin's entry from `marketplace.json`, or point the entry to the last safe commit.
3. **Tell users** in a GitHub advisory: affected versions, what can happen, what to do. Until a fix is out: `claude plugin disable <plugin>@dev-digest-ai-marketplace`.
4. **Release a fix** with a higher version ([releases](RELEASES.md)). Never move or reuse a published tag: users with a cached copy would not notice.
5. **Undo effects outside the plugin.** Going back to an old version does not restore files, settings or data the unsafe version changed. List them in the advisory.
6. **Write down the cause** and add a check or an eval that would have caught it.
