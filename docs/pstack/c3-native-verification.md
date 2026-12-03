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

## Kilo checkpoint follow-up

On 2026-12-03 KST, Kilo CLI 7.8.40 with Vertex Gemini 3.1 Flash Lite ran a new disposable fixture at `d966a475719167b59fcfa2fddd430983bc3d335b`. The baseline test run exited 1 with one pass and one failure. A private checkpoint held the base SHA, the known failure, the one-file scope and the pending command. Kilo's noninteractive command catalog in this scratch checkout omitted the installed `poteto-mode` entry, so the probe supplied the pinned Session pickup path explicitly and kept the existing model and permissions.

The controller recorded a native session ID and `step_start`, then sent SIGINT to the owned process group. The client exited by signal after 9.54 s with no `step_finish`. The same native session ID produced a response stream after restart, but its commands only inspected directories. It made no tracked changes, and the controller stopped it at the 90 s deadline. This attempt did not return the HTTP 400 from the earlier probe.

After checking the saved HEAD and clean worktree, a fresh Kilo session received the checkpoint with `--file`. Its single command verified the recorded HEAD, ran `node repair-fixture.mjs`, and reran `node --test --test-reporter=tap total.test.mjs`. The native tool exited 0 with two passes and zero failures. The session finished in 11.89 s. An independent shell rerun matched the counts and confirmed `total.mjs` was the only changed tracked file. The disposable repository had no remote.

For an explicit checkpoint recovery in Kilo, use the saved checkpoint and the exact worktree path when starting a fresh session. Use the same provider and current permissions. Ask the session to open the pinned pickup workflow and run only the recorded pending command. Verify the expected Git HEAD before allowing changes.

```sh
cd "$pstack_worktree" &&
  test "$(git rev-parse HEAD)" = "$pstack_checkpoint_head" &&
  kilo run --format json --model "$pstack_model" --file "$pstack_checkpoint" -- "$pstack_resume_prompt"
```

The [receipts](c3-native-receipts.json) and [decision log](c3-native-decisions.tsv) record the fixture results. Active-turn native continuity and checkpoint-based task completion have different outcomes.

## Kilo recovery during an active local tool

On 2026-12-03 KST, Kilo CLI 7.8.40 with Vertex Gemini 3.1 Flash Lite started a local Node hold command in a private Git fixture. The separate controller observed the ready marker, its live child process and the native session ID before sending SIGINT at 8.644 s. The client exited by signal with one started step and zero completed steps. The fixture remained at the recorded HEAD, and the original test run had one pass and one failure.

A second invocation used the same installed client, provider profile, worktree and explicit session ID. It read the pinned Session pickup text and ran the pending one-file repair with the saved HEAD. The command exited 0 and the answer recovered the random identifier from the first prompt. The second prompt omitted that identifier. The local native export independently confirms the marker match, its absence from the resume prompt and the interrupted Bash tool in a running state. The ready file was written after that tool started and before the resume prompt. The hold command ran only in the first invocation. The resumed client completed in 11.06 s, and an independent shell rerun confirmed two passing tests and zero failures. Git HEAD remained fixed and only the fixture source changed.

This run used two Kilo CLI invocations and observed no interactive approvals. The client reported a resume cost value of 0.003061525 for three completed steps. The interrupted call did not emit a completed-step cost. Billing totals are unavailable. [Active-tool receipt](c3-kilo-active-tool-receipt.json) · [Probe design](c3-native-design.md#kilo-interruption-after-a-local-tool-starts)

## Scheduled pickup after an originating process crash

On 2026-12-03 KST, a private macOS fixture committed two Node tests and the pinned Session pickup text. An owned process started Codex CLI 0.169.0, waited for a saved native session and wrote the pending command and fixture HEAD to a checkpoint. The controller sent SIGKILL, waited for the process to exit and then bootstrapped a temporary one-shot job in the existing user's launchd domain. The observer's only work after registration was to collect evidence and clean up the temporary job.

The job wrote its start record 12.113 seconds after the plist was written. Its parent was launchd. It checked the checkout, resumed the same native session, restored the original marker and invoked the pending test command once. The command and an independent shell rerun each passed both tests. The stale-HEAD control refused the task before opening the CLI. A service lookup confirmed the unique registration was absent after cleanup. The Mac's boot time was unchanged.

The first receipt's cross-process clock comparison was inconclusive. Python 3.9.6 on macOS does not give separate processes a shared reference for `monotonic_ns()`. The controller's wait-before-bootstrap order and the checkpoint, plist, worker-start and completion file timestamps establish the sequence. [Python clock documentation](https://docs.python.org/3.10/library/time.html#time.monotonic) · [Sanitized receipt](c3-wake-and-live-provider-receipt.json)

The scheduled job ran after the originating process died while the Mac and login session stayed active. This result covers a process crash and timed pickup under the native OS scheduler. `StartInterval` jobs can miss an interval during sleep. The temporary GUI-domain registration ends with the login session. A machine reboot, login loss, system sleep and unattended wake from a powered-off host have separate acceptance conditions. [Verification design](c3-wake-and-live-provider-design.md)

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

- Kilo recovered the fixture in the same session after an active local tool was interrupted. The earlier HTTP 400 and deadline remain recorded for the boundary before a local tool was observed. A fresh session with the saved checkpoint remains the fallback. Timed pickup on an awake Mac passed. Host reboot, sleep or logout and live provider rate limiting still need runtime checks.
- The two authorized GitHub issue handoffs and the full no-merge queue test remain open under [C3](https://github.com/dhs-shine/ai-assistant-platform/issues/107).

The independent audit flagged missing test totals, provider identity and the detached-state check in the first evidence summary. The [sanitized receipts](c3-native-receipts.json) include those fields from the test reports, native session export and Git. A fresh audit found evidence for the initial rehearsal claims. The [decision log](c3-native-decisions.tsv) also records the later Kilo probes using their own receipts. The log was appended with the pinned upstream helper. Its timestamps record when the decisions were logged. The runtime durations above come from the individual test invocations.
