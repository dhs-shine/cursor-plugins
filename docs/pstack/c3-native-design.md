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
