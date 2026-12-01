---
name: poteto-mode
description: Explicit entry point for running the project's pinned P-stack workflows in Codex. Invoke with $poteto-mode or select Poteto mode in the skill picker.
disable-model-invocation: true
---

# Poteto mode in Codex

1. Use this entry only when the current user explicitly invokes poteto-mode. Read [Codex mappings](references/codex.md) from this skill folder.
2. From the user's Git working directory, run `node "<absolute directory containing this SKILL.md>/bundle-paths.mjs"`. If it fails, report the diagnostic and stop the P-stack workflow.
3. Read the full original router at the returned `router` path. Follow its workflow selection and read the chosen original playbook beside the router under `playbooks/`. Resolve referenced skills from the returned `pstack` or `teamKit` directory. Apply the Codex mappings when a workflow uses a Cursor-specific capability.
4. Verify the user's actual outcome and report the observed result, evidence, and any capability gaps. Apply the repository's rules and current task permissions throughout.
