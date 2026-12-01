---
name: poteto-mode
description: Run the original, pinned P-stack workflow for an explicitly opted-in task in Antigravity.
disable-model-invocation: true
---

# Poteto mode in Antigravity

Use this skill only when the user explicitly invokes `/poteto-mode`. The user's request, the current host's execution mode and sandbox, and the workspace's instructions govern the task.

1. Run the bundle status command from the user's Git working directory. If it contains an angle-bracket placeholder, substitute the absolute directory containing this SKILL.md.
   ```sh
   node "<absolute skill directory>/../../../scripts/pstack-bundle.mjs" status --project
   ```
   Stop the workflow and report the diagnostic if the command fails or returns a null `directory`.
2. From the verified `directory`, read `pstack/skills/poteto-mode/SKILL.md`, select its original playbook, and read that file under `pstack/skills/poteto-mode/playbooks/`. Resolve P-stack and Cursor Team Kit references from the `pstack/` and `cursor-team-kit/` trees in the same release.
3. Use native Antigravity terminal, browser, planning, and subagents only as supported and authorized. Inherit the selected model. Translate Cursor tool names to actual host tools; record unavailable facilities, including Cursor cloud execution, wake and Bugbot. Use the pinned Team Kit `control-cli`, `control-ui`, or `deslop` instructions when the selected playbook requests them.
4. Reproduce and verify using the same user surface. Report the observed outcome, evidence or decision log, and any unverified behavior. Use the current forge permissions; authorization for a local edit does not authorize a push, PR, merge, or deployment.
