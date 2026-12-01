---
description: Run the original, pinned P-stack workflow in this workspace
---

# Poteto mode in Kilo

The user's explicit `/poteto-mode` command selects this workflow. Follow the user's scope and workspace rules, and keep the current agent permissions, model, and Vertex provider settings.

1. From the user's Git working directory, run:
   ```sh
   {{bundle-status}}
   ```
   Stop the workflow and report the diagnostic if the command fails or returns a null `directory`.
2. Read `pstack/skills/poteto-mode/SKILL.md` in the verified `directory`. Select and read the original playbook under `pstack/skills/poteto-mode/playbooks/`. Open the pinned skill files directly in `pstack/` and `cursor-team-kit/` when the playbook references them.
3. Use Kilo's terminal, planning, and available browser and subagent tools within the selected mode's permissions. Use the current model for local work and record absent capabilities. Cursor cloud agents, native wake and Bugbot need verified substitutes before they can be used. Keep Agent Manager and Vertex configuration under the user's control.
4. Verify the result on the user's surface and report the evidence or decision log. Perform forge writes only within the user's explicit authorization.

Task: $ARGUMENTS
