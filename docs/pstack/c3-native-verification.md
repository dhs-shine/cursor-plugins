# Native session recovery and independent review

Use these steps for an explicitly requested P-stack run. Keep the native client and permissions that the operator selected. Save the worktree, base commit, active P-stack revision, the native session ID and the condition that marks the task complete. Keep raw transcripts and session IDs in a private local directory. The pinned Session pickup playbook describes how to recover the next unverified step.

## Continue a local task

1. Finish an atomic change or record where it stopped. Keep the prior failing test and any pending changes in the run's own worktree. Use the upstream `show-me-your-work/scripts/log.sh` to append the reason, evidence pointer and result to `decisions.tsv`.
2. Reopen the recorded worktree and check its branch, HEAD and dirty paths against the checkpoint. Use the client and account that created the session. Preserve sandbox and approval settings when starting the resume command.
3. Continue by the explicit ID. Ask the resumed session to read the pinned `poteto-mode/playbooks/session-pickup.md` and pick up the first unfinished action. If the client cannot load the ID, use the recorded checkpoint and a fresh authorized session in the same worktree.
4. Rerun the original user-visible check at the candidate revision. Record its exit code and the files that changed.

| Client | Native commands and ID source |
| --- | --- |
| Codex | Start a saved `codex exec --json` session and take `thread_id` from `thread.started`. Resume with `codex exec resume --json "$pstack_session_id" "$pstack_resume_prompt"` in the same worktree. |
| Antigravity CLI | Use `agy --sandbox --print-timeout <duration> --output-format stream-json -p <prompt>` with the approved mode. Capture `conversation_id` from the stream and continue using `agy --resume <id>` with the same mode and permissions. |
| Kilo | In an existing provider profile, take `sessionID` from a `kilo run --format json` event. Use `kilo run --session "$pstack_session_id" --format json "$pstack_resume_prompt"` with the same model and worktree. If the interrupted turn returns a terminal provider error, open a fresh session in the same worktree and supply the saved checkpoint. |

Authorize the scope of any Git writes separately from continuing a local task. For Autopilot Stack, the verified handoff is the stopping point. Keep the native session and decision log private unless an authorized reviewer needs sanitized evidence.

## Fixture and local verification

Measured on 2026-12-02 KST with Node 24.19.0, Git 2.54.0 and bundle `792440e8a560a4a3f63748cdee70491ecd412982`. The disposable repository had no remote. Its `total.mjs` summed arrays with a reducer that had no initial value. A passing test checked that `total([2, 4])` yields 6. A failing test checked that `total([])` yields 0. The repro and follow-up both used `node --test total.test.mjs`.

For the process interruption, a second fixture command wrote a local readiness file and waited up to 45 seconds. The controller waited for both a saved Codex ID and the readiness file, then sent SIGINT to the fixture process group. The initial turn had already recorded the failing test command. The resumed prompt omitted the random marker from the initial turn. It asked the agent to read the pinned Session pickup playbook, fix only `total.mjs` and verify the result.

## Native session results

| Client | Starting result | Resume result |
| --- | --- | --- |
| Codex CLI 0.169.0 with GPT-6.2 Sol | Baseline exited 1. The first turn recorded that failure and was interrupted at the hold command after 9.18 s. The client exited 1. | Explicit same ID, exit 0 in 22.14 s. The agent recovered the prior marker, read Session pickup and did not rerun the hold command. Only `total.mjs` changed and both tests passed. |
| Antigravity CLI 1.5.21 | A 3 s print limit returned `print_timeout` and exit 3 after 7.10 s of wall time, including startup. | Explicit same ID, exit 0 in 7.84 s, with the original marker restored. |
| Kilo CLI 7.8.40 with Vertex Gemini 3.1 Flash Lite | Saved checkpoint completed and returned a session ID in 7.63 s. | Explicit same ID, exit 0 in 5.69 s, with the original marker restored. |
| Kilo CLI 7.8.40 with Vertex Gemini 3.1 Flash Lite | A separate text-only turn emitted its session ID and `step_start`. The controller sent SIGINT at 14.39 s, before `step_finish`. | Explicit same ID, exit 1 in 4.35 s. Vertex returned a terminal HTTP 400 indicating missing prompt parts. The marker could not be restored. |

A fresh Kilo session on the same profile received a saved checkpoint containing a handoff marker and next action. It echoed both and exited 0 in 8.14 s. This follow-up checked that Kilo can read the checkpoint after the failed resume. The fixture did not ask Kilo to run the recorded next action.

## Independent review

Use a fresh native review conversation with its own worktree and a read-only task. Give it the exact base and candidate commit, the expected behavior and the test command. Ask it to confirm HEAD, inspect the diff and rerun the actual test. Verify the detached worktree is clean after review.

```sh
pstack_reviewed_head="$(git -C "$pstack_implementation" rev-parse --verify HEAD)"
git -C "$pstack_implementation" worktree add --detach "$pstack_review_worktree" "$pstack_reviewed_head"
test "$(git -C "$pstack_review_worktree" rev-parse --verify HEAD)" = "$pstack_reviewed_head"
git -C "$pstack_review_worktree" status --porcelain
# Run the native reviewer and record the result at pstack_reviewed_head.
test "$(git -C "$pstack_implementation" rev-parse --verify HEAD)" = "$pstack_reviewed_head"
```

The final check compares the verdict to the current candidate. A mismatch sends the current candidate back for verification and review.

A fresh agy session used Gemini 4 Hydrogen Low in plan mode with the native terminal sandbox. In 13.92 s it checked detached HEAD `7800628fe03c157346e7ea1fda375cccf4a985ae` against base `bb636c560c349f0f21c6fe5d45d20f14a863bf93`, inspected the explicit empty-array guard and ran the two tests. The worktree stayed clean. The reviewer returned APPROVED and both tests passed. An empty commit advanced the candidate to `eb02b895b6f5c5aedec1c4b897ecc0623ece7161`. The tree stayed identical and the recorded verdict was rejected for the new HEAD. The local fixture had zero merge commits.

## Attention

Reviewed by Gemini 4 Hydrogen Low.

- Kilo active-turn resume remains open after the HTTP 400. Unattended wake, host loss and provider rate limiting also need runtime checks.
- The two authorized GitHub issue handoffs and the full no-merge queue test remain open under [C3](https://github.com/dhs-shine/ai-assistant-platform/issues/107).

The independent audit flagged missing test totals, provider identity and the detached-state check in the first evidence summary. The [sanitized receipts](c3-native-receipts.json) include those fields from the test reports, native session export and Git. A fresh audit found evidence for the initial rehearsal claims. The [decision log](c3-native-decisions.tsv) also records the later Kilo probes using their own receipts. The log was appended with the pinned upstream helper. Its timestamps record when the decisions were logged. The runtime durations above come from the individual test invocations.
