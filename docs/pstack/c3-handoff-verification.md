# C3 sequential local handoff verification

On 2026-12-02 KST, two closed GitHub issues were replayed in order using the pinned [Autopilot Stack playbook](../../pstack/skills/poteto-mode/playbooks/autopilot-stack.md) as the handoff contract. Each candidate was tested, independently reviewed on a detached checkout, and handed off as a local Git bundle. The live GitHub queue acceptance remains open under [C3 #107](https://github.com/dhs-shine/ai-assistant-platform/issues/107).

Both worktrees started at the parent of the original fix. A disposable Git project held the installed P-stack bundle at revision `792440e8a560a4a3f63748cdee70491ecd412982`. Both adapter probes failed on their baselines and passed after replaying the original patch with `git cherry-pick -x`. The replay commits have distinct IDs and the same trees as the original fixes. See the [rehearsal design](c3-handoff-design.md), [receipts](c3-handoff-receipts.json) and [decision log](c3-handoff-decisions.tsv) for scope and evidence.

## Issue 105

The [Codex issue](https://github.com/dhs-shine/ai-assistant-platform/issues/105) supplied the registration slice. With the bundle active, `node scripts/pstack-codex.mjs install "$pstack_project"` exited 1 with `MODULE_NOT_FOUND` on the baseline. The same command exited 0 on `e51dd9935831352d075231155195c6b54344998d`, created the local skill link, and reported no change on a second run. Its resolver returned the expected bundle revision and its policy disabled implicit invocation.

`node --test scripts/pstack-codex.test.mjs` passed two tests. Gemini 4 Hydrogen Low ran the same suite in a detached worktree, confirmed the inspected HEAD, and approved it with two passes. The first receipt check stopped because the native terminal emitted CRLF. Normalizing the saved output recovered the original counts and let the handoff continue without a second model call.

## Issue 106

The [Antigravity and Kilo issue](https://github.com/dhs-shine/ai-assistant-platform/issues/106) supplied the Google Antigravity VS Code registration slice. `node scripts/pstack-client.mjs install antigravity-vscode "$pstack_project"` exited 1 with usage on the baseline. The same command exited 0 on `d6b75b619da367a862a6e26276e0d5086db5476e` and wrote `.agent/skills/poteto-mode/SKILL.md`. A second install reported no change. The generated status command ran successfully from the disposable project and returned the active revision.

`node --test scripts/pstack-client.test.mjs` passed two tests. A new Gemini 4 Hydrogen Low session ran the suite from its own detached worktree, confirmed the inspected HEAD, and approved it with two passes. This rehearsal exercised the extension registration CLI. The earlier [C2 verification](c2-verification.md#editor-acceptance) covers live editor invocation.

## Handoff and order

Git verified both bundles. A separate local repository restored each branch from its bundle and confirmed its tip matched the reviewed candidate. The first verified bundle was handed off before the second worktree began. The scratch clone had zero remotes, its trunk stayed at `d080f3e934bbd84cd37e95bf242850de9dcc73a5`, and neither candidate was reachable from trunk. The two replay branches had zero merge commits and zero queue pushes or PRs.

To reproduce, start a private clone with no write remote, use the two base and fix pairs in the [design](c3-handoff-design.md#worklist-and-observed-gaps), and run the probes above before and after each cherry-pick. Install the pin with `node scripts/pstack-bundle.mjs install --project "$pstack_project"` before the baseline probe. Follow the [detached review procedure](c3-native-verification.md#independent-review) and verify the copied candidate again before handoff. The bundle uses the historical base as a prerequisite.

```sh
git bundle create "$pstack_bundle" "$pstack_branch" "^$pstack_base"
git bundle verify "$pstack_bundle"
git bundle list-heads "$pstack_bundle"
```

Keep raw native events and local bundle files in a private scratch directory. The versioned receipts record the commit and SHA-256 digest for each bundle.

## Attention

Reviewed by Gemini 4 Hydrogen Low. The first audit requested direct evidence for the CRLF recovery. The receipts now include the original terminal line endings and the recovered totals.

New operator-designated issue work on GitHub, remote CI at each candidate head, recovery after host loss, and throttling against a live provider remain open. The [provider failure rehearsal](c3-recovery-verification.md) records native Codex behavior under local faults. The earlier [native rehearsal](c3-native-verification.md#native-session-results) records the active Kilo interruption that returned HTTP 400.
