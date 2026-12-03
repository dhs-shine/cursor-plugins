# C3 native session recovery and independent review

## Baseline

[C3](https://github.com/dhs-shine/ai-assistant-platform/issues/107) follows the C0 through C2 integration work. The clean branch `codex/pstack-c3-native` starts at `474d1fb` in `dhs-shine/cursor-plugins`. The shared bundle pins upstream `792440e8a560a4a3f63748cdee70491ecd412982`. The previous editor and CLI checks exercised explicit opt-in, and the agy test already resumed an interrupted print turn. Client adapters do not yet explain how to continue a locally interrupted task or how to keep a separate review tied to the revision it inspected.

The pinned `poteto-mode/playbooks/pause-safely.md` and `session-pickup.md` define the decision checkpoint and resume point. `show-me-your-work/scripts/log.sh` supplies append-only decision records. `autonomous-run.md` and `autopilot-stack.md` rely on Cursor-specific wake, agent and forge behavior. This increment checks the native local mechanisms before adding any runtime handling.

## Acceptance for this increment

| Surface | Evidence required |
| --- | --- |
| Codex CLI | Reproduce a failing fixture test. Start a saved session, interrupt its in-flight local command, then resume by the explicit session ID. Prove context continuity independently of Git and retest the corrected fixture. |
| Antigravity CLI | Exercise bounded print-mode interruption or reuse versioned evidence for the already measured timeout, then confirm native resume and use a separate Gemini conversation for review. Keep terminal restrictions and the current provider profile. |
| Kilo CLI with Vertex | Run a continuation by explicit session ID on the installed client. Record whether it restores a completed checkpoint or recovers an interrupted active run. |
| Git and review | Use a separately checked-out, detached revision for the reviewer. Capture the tested head and rerun the actual test. Show that a subsequent branch head invalidates the reviewed result, including when the code patch is unchanged. |
| P-stack provenance | Reuse the upstream log helper for checkpoint, interruption, resume, verification and review rows. Preserve sanitized evidence in the fork's docs and keep raw fixture logs and session IDs in a private temporary directory. |

## Sequence and failure modes

1. Run the tests in disposable Git repositories. Use a Node CLI with a small known regression and a bounded local command that makes interruption observable. Sessions may write only the fixture files specified in their prompt. Limit each local process and keep model session state available for continuation.
2. Record the native session ID before interrupting the owned process. Save the baseline exit code and verified branch head separately from the transcript. If the process does not record an ID or the client cannot reload a saved turn, record the result as inconclusive. Never substitute the newest unrelated conversation.
3. Resume on the same workspace and verify the user-visible output and test exit code. Capture the candidate commit, create a separate detached worktree for review, and bind the result to the full candidate SHA. The review invocation must have a fresh conversation and be able to inspect the patch and run the tests. Stop if the worktree changes during review. Any later branch head requires fresh verification before a claim about that head.
4. Document only the native paths measured here and link the instructions from the existing usage guide. Cover client exit, terminal timeout, missing sessions, stale heads, permission requests, and how evidence remains inspectable. Use the existing Git and verification commands and the pinned decision log helper.

Each fixture has local handoff only. Live GitHub queues, remote wake, background execution across host loss, cross-client session transfer, 429 recovery, and actual issue delivery remain separate C3 acceptance cases. The local experiment may justify a future minimal adapter if native execution leaves a reproducible gap.

## Progress

- Done. Audited the pinned source playbooks and current host boundaries.
- Done. The [native rehearsal](c3-native-verification.md) verifies Codex interruption recovery, agy timeout recovery, Kilo checkpoint continuation and independent local review. The Kilo probe also records a terminal provider error when resuming an interrupted turn and the result of opening a fresh session with the saved checkpoint. C3 tracks the remaining runtime and GitHub cases.

## Kilo checkpoint follow-up

### Baseline and gap

The clean branch `codex/pstack-c3-kilo-checkpoint` starts at `d59802b3620418209d88f2df258e68adb7dcccc6` in the fork. The installed Kilo CLI 7.8.40 with Vertex Gemini 3.1 Flash Lite has recovered a completed turn by session ID. When the same client tried to continue an interrupted active turn, Vertex returned HTTP 400 for missing prompt parts. A fresh session read a checkpoint. That experiment ended before executing the pending action. The follow-up measures native session continuity and completion of the checkpointed task separately.

### Experiment

1. Create a disposable Git repository without a remote. Commit a small JavaScript fixture with one passing test and one failing test. Before the client starts, check the failing test and save a private checkpoint containing the exact base SHA, fixture scope, failing command and pending action. The action is an idempotent local fixture repair that touches one named file.
2. Activate the verified bundle and the Kilo entry in that fixture. Use the installed Kilo CLI with its existing Vertex profile and JSON event format. Observe its session ID and active step, and send SIGINT to the owned process group once. Keep the terminal response private. Reopen only that exact session and use the saved checkpoint as the source of truth for what remains.
3. If the resumed session errors before local changes, validate the checkpoint's Git HEAD and changed paths independently, and supply it to a new authorized Kilo session. Require the new session to run the actual pending fixture repair and its tests. Capture the individual exit codes and compare the patch with the one-file scope. Then rerun both tests independently. Do not change provider settings or use broad tool auto-approval.
4. Record outcomes in the [native recovery guide](c3-native-verification.md) and [receipts](c3-native-receipts.json). Append decision and evidence pointers with the upstream log helper. Retain transcripts and session IDs privately. The test only requires the native Kilo process, the verified P-stack bundle, Node and Git. No compatibility code is planned.

### Failure boundaries

If interrupting the client races with a completed turn, record a completed-turn result. If the candidate HEAD has changed or another file is dirty, refuse to resume from the old checkpoint. If neither authorized session can perform the repair, record the tool error and any verified evidence. If a retry finds the desired fixture contents, run the tests on that state. Local process interruption, provider rejection and fixture task recovery each have an independent verdict. Host shutdown, unattended wake and the GitHub queue have separate acceptance cases.

Status. The native replay is recorded in the [Kilo checkpoint follow-up](c3-native-verification.md#kilo-checkpoint-follow-up). The temporary checkout’s command catalog omitted the wrapper, so the rehearsal named the pinned pickup workflow explicitly. Same-session recovery reached the controller deadline. A fresh session received the checkpoint as a native file attachment and ran the pending repair and tests.

## Kilo interruption after a local tool starts

### Baseline and scope

The clean branch `codex/pstack-c3-kilo-active-tool` starts from fork `main@bf283e69364580e87f2926b874c3c7260ca47991`. This is the next [C3 #107](https://github.com/dhs-shine/ai-assistant-platform/issues/107) acceptance check after the two AAP pilot submissions. The prior Kilo experiments interrupted after a native `step_start` event. That event alone cannot establish that a pending shell command acquired the workspace or started its side effect. The native CLI can restore a completed checkpoint. Its active-turn recovery has returned HTTP 400 once and reached the watch deadline in a second experiment. [Earlier client evidence](c3-native-verification.md#kilo-checkpoint-follow-up)

The new fixture observes a local hold command while it is active. It measures native recovery at this specific boundary using Kilo's normal terminal policy and its existing Vertex profile. A successful fixture would add evidence for one failure boundary. Client crashes and timeouts at other boundaries, account throttling, host reboot, and unattended wake have independent acceptance conditions.

### Procedure and acceptance

1. In a private standalone Git fixture with no remotes, commit a failing two-test JavaScript example and two local commands. The hold command writes a private readiness marker and waits at most 45 seconds. The repair command verifies the expected base revision, changes only the one fixture source file and runs the two tests. Preserve both the failing command and the exact expected patch in the controller.
2. Start the installed Kilo CLI with the existing Vertex model and JSON output. Require a native session ID, an active owned child and the hold marker before sending SIGINT once to the process group. The first prompt contains a random marker kept out of the resume prompt. If the hold never starts or the process completes first, report that boundary as inconclusive.
3. Record the client exit and verify the original Git HEAD and clean tracked source. Resume only the captured native session ID, at the same worktree, with the same client and permissions. The resumed turn must recover the original marker and perform the pending repair and tests. Check the resulting patch and rerun the tests separately. The marker and actual one-file patch are distinct predicates.
4. Limit each Kilo invocation to 75 seconds and use at most two calls in this check. Record tool denial, provider rejection, incorrect marker, missing patch, or timeout separately. Retain the existing fresh-session checkpoint procedure as the documented recovery path if native continuation does not complete. Run no production deployment or host power operation.

### Failure and rollback checks

The controller owns a disposable fixture and its process groups. It checks the recorded SHA and changed paths before resume, including untracked files outside the known fixture markers. A stale SHA or an unexpected file ends the probe. If the repair occurs but the client exits before reporting, preserve the patch evidence and mark context recovery only when the original marker is independently observed in the response. The direct test rerun must pass with zero failures. Keep the raw native event stream and session ID private. Record sanitized counts, command results, and a decision trail in the fork. No adapter or persistent default changes are planned.

Status. The [active-tool recovery receipt](c3-kilo-active-tool-receipt.json) records successful same-session completion for this fixture. The existing checkpoint-based fallback remains available.
