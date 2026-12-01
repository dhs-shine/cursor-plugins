# P-stack C1 Codex adapter

## Baseline and expected behavior

C1 is tracked in [AAP #105](https://github.com/dhs-shine/ai-assistant-platform/issues/105). This clean worktree starts at C0 `97f5e41` on `codex/pstack-c1`. C0 already provides a pinned installation, verifies it on `status`, and keeps both upstream plugin trees outside native skill discovery. A Codex user currently needs to supply the absolute path to the router. The missing part is a Codex-native entry point with an explicit invocation policy.

Both the installed Codex CLI (0.169.0) and VS Code extension backend (0.171.0-alpha.13.2) reported a temporary skill under `.codex/skills` with repo scope via `skills/list`. They also read `.agents/skills`, a discovery location shared with other clients. Use the measured Codex-specific location to avoid publishing the adapter into that shared location. Codex's public skill schema supplies the explicit-only policy in `agents/openai.yaml`. [Codex skill documentation](https://learn.chatgpt.com/docs/build-skills#optional-metadata)

## Surfaces and contracts

| Surface | Behavior |
| --- | --- |
| Codex CLI and VS Code | One project-local skill named `poteto-mode`, with implicit invocation disabled. Test plain and explicit requests independently. |
| Linked worktree | A separate entry and C0 installation are required. The resolver uses the current Git top-level directory, including when started in a nested directory. |
| C0 project or global install | The adapter uses the active project release. The standalone global bundle remains available by explicit path. |
| Cursor, Claude Code, agy, Kilo | Keep their source and generated trees. C2 owns native agy and Kilo integration. |
| GitHub and runtime controls | The user’s task, the repository rules, and the current Codex permissions apply. Mapping Cursor commands confers no authority to push, merge, deploy, configure credentials, or run outside sandbox limits. |

## Implementation

- Track the small Codex overlay in `harness/codex/poteto-mode/`. Include `SKILL.md`, guard metadata, a reference with native capability mappings, and a resolver that calls the existing C0 `status --project` command. Print the verified source router and the two component roots. The launcher reads the upstream router and the chosen original playbook with their relative references intact. It does not install upstream skills into Codex discovery.
- Add `scripts/pstack-codex.mjs install|uninstall [project-path]`. Install locates the selected Git checkout, verifies its C0 release before publishing the entry, and creates one `.codex/skills/poteto-mode` symlink to the fork overlay. Keep the fork checkout at a revision containing the overlay. Use an atomic non-overwriting symlink creation. Repeat install is a no-op for the same owned target. Colliding user files and foreign links are preserved. Remove only the link pointing to this overlay, even after bundle removal.
- Bind the skill to existing Codex tools as available. Use native planning, terminal, review/session facilities, or an explicit evidence gap. Inherit model selection unless an approved native mapping exists. Map read-only work to a read-only session. Treat Cursor wake, cloud execution, cross-vendor models, autonomous queues and unsupervised resumes as C3 acceptance work. Team Kit leaves are read from the same verified release.
- Extend the existing workflow with an adapter regression test. Add operating instructions and measured acceptance to `docs/pstack/`. No upstream files, service code, Git ignore, global settings, hooks or model config change.

## Validation

Run the C0 pin and lifecycle tests, the Claude Code drift check, and the new Codex adapter test. The latter checks normal and repeated install/removal, collisions, broken or missing bundle, project isolation and release changes. Validate skill discovery and model-visible implicit exclusion on both installed binaries. In a disposable Git repo, test Codex CLI initial prompt and `exec` explicitly and run the same ordinary request for comparison. Use a small user-visible regression as a workflow fixture and preserve a sanitized account of source file reads, the changed result and test evidence. Check the VS Code composer separately from its bundled backend.

## Failure modes and rollback

If state is missing or the active package fails C0 validation, resolution stops before reading a workflow. If the user rolls back with C0, the next explicit call resolves the older verified snapshot. Removing and reinstalling the symlink is independent of bundle rollback. Existing paths, including dangling foreign links, are collisions. Standard projects and sibling worktrees stay inactive until explicitly installed. A renamed or removed fork checkout leaves a dangling link; run uninstall from the original path after restoring the fork, or remove that known link manually. Installing into an existing user skill or symlinked parent requires choosing an unoccupied real project directory.

## Progress

- Done. C0 contract and both Codex discovery paths inspected.
- Planned. Implement the native wrapper and validate invocations, fallback and lifecycle. Record actual editor UI behavior separately from bundled backend behavior.
