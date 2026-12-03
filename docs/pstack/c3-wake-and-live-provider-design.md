# C3 scheduled pickup and live provider observation

2026-12-03 KST. [C3 #107](https://github.com/dhs-shine/ai-assistant-platform/issues/107). The clean fork branch `codex/pstack-c3-kilo-active-tool` starts at `46d5ac268ee931c26d1c9bee3fa1bfa208aafc7c` (main baseline `bf283e6`). The verification reuses the pinned [Session pickup](../../pstack/skills/poteto-mode/playbooks/session-pickup.md) and [decision log helper](../../pstack/skills/show-me-your-work/scripts/log.sh). The AAP checkout contains unrelated work. Only an isolated AAP worktree may receive the final handoff record.

## Observed boundaries

The existing [recovery record](c3-native-verification.md) proves an operator can interrupt and explicitly resume local CLI sessions. In the Kilo active-tool fixture, the controller sent SIGINT then started the second invocation itself. It never established that an independently scheduled action can pick up after the originating process disappears. The [provider rehearsal](c3-recovery-verification.md) proves the installed Codex CLI's behavior on injected 429 responses and preserves the response sequence. It cannot establish that a live provider returned 429 under current account conditions.

The installed macOS `launchd.plist(5)` documents a user-calendar or interval trigger and one-run jobs. The existing Aqua login can host a uniquely labelled one-shot test job. `StartInterval` may miss an interval during system sleep. A job bootstrapped from a temporary file is scoped to the current login session. The test targets an initiating process crash on an awake host. Actual sleep, logout, boot and host loss remain distinct surfaces.

| Surface | Current proof | Evidence in this increment |
| --- | --- | --- |
| Native session after owner crash | CLI resume requested by a live controller | An OS-managed timer launches a new worker after an owned driver dies, then the worker resumes the saved native session ID. |
| Workspace and scope | Kilo fixture patch verified | The child checks the checkpoint HEAD, tracked state and task command before making a provider call. Git has no remotes. |
| Live provider quota | Loopback 429 recovery and prior client quota reports | One normal agy print invocation against the already configured provider, plus review of retained evidence. Explicit status, retry hint and tool errors are recorded only if observed. |
| Host restart or login loss | No real host lifecycle test | Document OS and session boundaries. The shared Mac stays available for other active work. |

## Procedure and assertions

1. Use a private synthetic Git fixture outside both repositories. Commit a two-test Node case and copy the unchanged, pinned pickup text. Start the installed Codex CLI with the existing profile, read-only sandbox and approvals disabled. The initial turn acknowledges a random marker and yields a native session ID without running the pending verification command. An owned driver writes a private atomic checkpoint with that ID, fixture HEAD and next command, then waits.
2. Use a temporary plist under that fixture to bootstrap a uniquely labelled job into `gui/<uid>` with `LaunchOnlyOnce`, a 12-second `StartInterval`, and no login item. Kill only the owned driver with SIGKILL before registering the timed job. Observe the driver exit, launchd worker parent, unchanged boot time, clean checkout, session ID, marker recovery and successful execution of the pending Node test by the worker. The outer observer records evidence and never starts the resume request. One native prepare call and one native resume call are allowed in this fixture. Give each command a 60-second deadline.
3. Run the Node command independently and compare the two observed test totals. Record a bounded negative check with a stale expected HEAD in the same fixture. It must fail before any CLI invocation. Roll back the temporary job with `launchctl bootout gui/<uid>/<label>` even on timeout or failure, and confirm the unique service is absent. Keep the plist and raw CLI streams in the private temporary directory. Store only a sanitized receipt and an append-only decision trail.
4. Run `agy --sandbox --mode plan --output-format stream-json --print-timeout 15s --print <synthetic prompt>` once in a second empty fixture. Use the existing account limits and tool policy. A success is a healthy observation. A structured 429 or `RESOURCE_EXHAUSTED` establishes a live quota response when the client identifies it as such. Missing status, unrelated authentication errors or an expired client timeout leave that predicate unverified. Record any earlier quota reports with their source. No request bursts or account/settings changes are part of this check.

## Failure and rollback

A missing session ID, unexpected checkout change, denied launchd domain or owner still alive ends the relevant scenario. The scheduled worker exits before a provider call on stale HEAD or unexpected paths. The observer uses a private label and cleans only that label. Inspect receipt timestamps instead of inferring completion from an empty process list. If a resumed turn emits only a marker without executing the pending test, record session continuity independently and leave the task unfinished. No server, supervisor or persistent configuration is added.

Status. Scheduled pickup on an awake host and stale-checkpoint refusal passed. A live agy request completed without a quota event. [Measured results](c3-native-verification.md#scheduled-pickup-after-an-originating-process-crash) · [Sanitized receipt](c3-wake-and-live-provider-receipt.json)
