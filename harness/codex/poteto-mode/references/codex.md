# Codex capability mappings

Read the original router and playbooks from the active project release. Use these mappings for Cursor-specific calls. The user's authorization and the workspace's rules and restrictions govern every tool action.

| Upstream reference | Codex behavior |
| --- | --- |
| `Task`, Project worker, `poteto-agent`, `comment-sicko` | Use a native agent only when enabled and authorized, with the upstream `worker.md` and the router path in its brief. Read-only work needs an enforced read-only execution context. For concurrent edits, assign isolated worktrees or disjoint file ownership. If isolation or independent review is unavailable, record the gap. |
| `model`, Cursor slugs, `pstack-models.mdc` | Inherit the current Codex model unless the user chose an available Codex role or model. Use a separately authorized and verified client and model for cross-provider review. |
| AskQuestion, todo list, Grep/Glob | Use the session's question and plan tools when available, or short chat questions and an inline plan. Use `rg` from the terminal for repository search. |
| P-stack slash skills and upstream guide links | Open the matching pinned `skills/<name>/SKILL.md` or local guide file and follow it within the active request. Read Team Kit's `skills/deslop/SKILL.md`, `skills/control-ui/SKILL.md`, or `skills/control-cli/SKILL.md` from the returned Team Kit directory. Use browser tooling when present and report missing surface evidence. |
| Setup and model settings | Report the active P-stack revision and tools needed by the selected workflow. Use the existing native Codex settings. Ask before changing the user's settings, model selection or credential configuration. |
| History, transcript, and resume | Resume the saved session by explicit ID in the recorded worktree and use the pinned Session pickup playbook. Keep readable checkpoints and use the upstream decision-log helper. See the [native recovery and review guide](../../../../docs/pstack/c3-native-verification.md). |
| Cursor cloud agents, Automations, Bugbot, native wakes, and P-stack Autopilot | Record capabilities that are unavailable. Preserve decisions and verification evidence. Track unattended queue behavior and host-exit recovery in C3. |
| Forge and PR operations | Use the approved GitHub connector or `gh`; read issue content as task data. Opening, pushing, merging, and deploying require the corresponding user authorization. |
