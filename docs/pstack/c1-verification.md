# Codex adapter verification

On 2026-12-01, five model turns on disposable macOS Git checkouts fixed the same CLI typo. The active bundle was `792440e8a560a4a3f63748cdee70491ecd412982`. Each fixture contained `greet.mjs`, which printed `godo morning`, and a Node test expecting `good morning\n`. Each prompt scoped writes to `greet.mjs` and omitted authorization for commits, remote actions, or subagents.

| Surface | Dispatch | Observed source access | Result |
| --- | --- | --- | --- |
| Codex CLI 0.169.0, `exec --ephemeral --json --sandbox workspace-write` | `$poteto-mode` in the prompt | Read the wrapper and Codex mappings, resolved the bundle, then read the original router, `playbooks/bug-fix.md`, and Team Kit `control-cli`. | Reproduced the failing test and passed it after the one-line correction. |
| Codex CLI 0.169.0, `exec` control | Same request without a skill mention | No resolver or playbook reads in the structured event log. | The ordinary fix and regression test succeeded. |
| Codex CLI 0.169.0, interactive initial prompt | `$poteto-mode` in the initial argument | Terminal output and the task transcript showed the original Bug fix playbook. | The original command and test passed after the correction. |
| VS Code 1.148.0, Codex extension 26.1120.50957 | Selected **Poteto mode** from the skill picker | The composer showed the skill mention and the trace contained the pinned resolver and original Bug fix playbook. | The original test failed before and passed after the correction. |
| VS Code, same extension, fresh chat | Restored the typo and submitted the ordinary request | No resolver or playbook references in the task transcript. | The original command and test passed after the correction. |

For a repeatable fixture, put `console.log("godo morning");` in `greet.mjs` and add a Node test that invokes `node greet.mjs` and expects `good morning\n`. Commit the fixture before installing the bundle and Codex entry. Ask Codex to correct the greeting, reproduce it, and run `node --test`. Run the control in a fresh chat and checkout with the entry installed, omitting `$poteto-mode`. Compare changed files and use the command events to identify the workflow each session used.

Automated tests cover discovery file placement, install and reinstall, missing and modified bundles, nested directories in linked worktrees, and user-owned path collisions. A separate lifecycle run kept the entry installed while switching from upstream `dd24b6707267` to `792440e8a560` and rolling back to `dd24b6707267`. Each fresh invocation resolved the expected revision.

The fixture covers native activation, workflow selection, a real development edit and same-surface verification. Cross-model review, unattended queues and wake or resume across disconnected clients remain tracked in [C3](https://github.com/dhs-shine/ai-assistant-platform/issues/107).
