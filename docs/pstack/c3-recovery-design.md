# C3 provider failure and stall rehearsal

Status **Verified against a loopback provider**. [Verification record](c3-recovery-verification.md). Tracking [C3 #107](https://github.com/dhs-shine/ai-assistant-platform/issues/107).

## Current state and scope

The clean `codex/pstack-c3-recovery` worktree starts at cursor-plugins main `959d3f921f83208e3b02edc59cf43617b5992e3e` (PR #6). The [native rehearsal](c3-native-verification.md) covers an interrupted Codex command, an agy deadline, and Kilo checkpoint recovery. The [handoff rehearsal](c3-handoff-verification.md) covers ordered local work. Neither pins how a native client reacts when a provider responds with HTTP 429 or sends SSE headers and then stalls.

The pinned [Autonomous run playbook](../../pstack/skills/poteto-mode/playbooks/autonomous-run.md) requires a checkable exit condition and a checkpoint for each iteration. [Session pickup](../../pstack/skills/poteto-mode/playbooks/session-pickup.md) resumes from the last verified point. The existing `pstack/skills/poteto-mode/scripts/watch-pr/policy.ts` retry is for GitHub check queries. Its status is insufficient evidence about model-provider requests. The installed Codex CLI exposes a custom Responses provider with retry and idle settings. See the [Codex configuration reference](https://developers.openai.com/codex/config-reference/). The experiment measures the running binary. No provider-side fault has been identified in a live account.

## Test surface and contract

Use the installed Codex CLI 0.169.0 and a disposable Responses endpoint on IPv4 loopback. There is no live model or provider call in this rehearsal. Run `codex exec --ignore-user-config --ephemeral --skip-git-repo-check --sandbox read-only --json` with a fixture-specific model and provider, one HTTP retry, one stream retry and a short idle limit. The fixture supplies no provider credential. Fail the run if the endpoint receives an authorization header. Keep the native provider selection command-scoped and use a temporary working directory. Measure inference attempts on `POST /v1/responses`. The first control completed the turn but also issued `GET /v1/models`. Return HTTP 404 for that catalog path as in the successful control and count catalog requests separately from inference.

| Case | Provider behavior | Evidence |
| --- | --- | --- |
| Control | Sends a complete text turn as SSE | A single HTTP request, the completion marker and native exit 0 establish the positive control. |
| HTTP retry control | Sends HTTP 503 once, then completes on the next request | Verify that the configured client can retry a failed HTTP request. |
| Rate limit without advice | Sends HTTP 429 without `Retry-After`, then can complete on the next request | Observe the status sequence, native exit and whether the completion marker appears. |
| Transient rate limit with advice | Sends HTTP 429 with `Retry-After: 1` once, then completes on the next request | Observe a delayed retry and a completed turn. |
| Persistent rate limit with advice | Always sends HTTP 429 with `Retry-After: 1` | Observe the delayed retry, native failure and absence of a successful turn once the retry budget ends. |
| Stalled stream | First response starts SSE and leaves the connection open without more events, second sends a complete turn | Observe the retry interval and recovered completion while the fixture supplies no further events on the first connection. |
| Persistent stall | Every response starts SSE and stays open | Observe the retry count, native terminal result and lack of a successful turn. |

Record HTTP attempt counts and timing separately from native JSON turn events. A second request alone does not prove recovery. Require a text marker and a completed native turn. A timeout imposed by the fixture controller is a blocked observation requiring investigation. If the control fails, fix the probe before interpreting any fault result.

The first complete run sent one inference request in each 429 case and ended the turn on that response. The 0.169.0 provider builder disables HTTP transport retries for 429 and permits them for 5xx. With `Retry-After: 1`, the later probe saw a second request and successful completion after roughly one second. The Responses error mapper retains server advice. The turn's error policy can use that advice to retry within the stream budget. The persistent advised case checks the bound. See the [provider builder](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/model-provider-info/src/lib.rs), [error mapper](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/codex-api/src/api_bridge.rs), [error policy](https://raw.githubusercontent.com/openai/codex/rust-v0.169.0/codex-rs/protocol/src/error.rs) and [stream retry controller](https://raw.githubusercontent.com/openai/codex/rust-v0.169.0/codex-rs/core/src/responses_retry.rs).

## Implementation and validation

1. Put the explicitly invoked probe at `scripts/pstack-recovery-probe.mjs`, using Node's built-in HTTP and process APIs. Use an ephemeral port and finite fixture process deadline. Close the server and every stalled socket at the end of each case. Emit request status, duration, exit and terminal event evidence. Keep raw response bodies, headers, prompts and session IDs out of the receipt.
2. Run `node scripts/pstack-recovery-probe.mjs` with the measured client. Repeat it to check that the sequence and outcome are stable across runs. Test the receipt claims against the observations. Record any unsupported case as inconclusive. Use the pinned `pstack/skills/show-me-your-work/scripts/log.sh` for the decision log. Add a link to the evidence from `docs/pstack/README.md`.
3. Run `node --check scripts/pstack-recovery-probe.mjs`, the P-stack bundle and documentation checks, the generated harness and plugin checks, and the eight existing bundle/adapter tests. Verify the PR's latest head and CI before merging this repository's documentation and probe changes.

## Failure modes and boundaries

Each case starts a fresh ephemeral CLI process and reuses no sessions. One local fixture process owns the listener and the CLI process. A fixture failure ends at the deadline and shuts down open sockets. A capped provider failure cannot be marked complete or start the next queued task. Preserve the last verified checkpoint and exit predicate before any later resume. A genuinely rate-limited service may use different errors or retry instructions. The local observations establish behavior only for the measured client, settings and response shapes. Actual provider throttling, host loss and the live GitHub queue are separate acceptance cases. No shared settings, automated runner, scheduled job or migration is needed.

## Context-window rejection and checkpoint pickup

This follow-up starts on the clean branch `codex/pstack-c3-context-limit` at fork main `fbfd42a6fba68bc186176612d0c23800adf47928`. The existing loopback probe covers HTTP retry advice and SSE stalls. It currently has no way to distinguish a provider-declared context-window rejection from a generic failed turn. The installed Codex CLI reports this error through the Responses SSE adapter. Its pinned upstream test uses a `response.failed` frame with `response.error.code=context_length_exceeded`. [Pinned Codex response tests](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/codex-api/src/sse/responses.rs#L1119-L1128)

Extend `scripts/pstack-recovery-probe.mjs` with one additional terminal-case probe. Return HTTP 200 with `response.created` and then the structured SSE failure. Configure the fixture to return a valid completion on a hypothetical second request, so the receipt can prove whether the native client retries the rejected turn. Require one inference attempt, a context-window failure, native exit 1, and no completion event or marker. Reuse the current deadline, provider overrides, sanitization and fixture cleanup.

Exercise the recovery playbook independently in a disposable Git worktree. Save a checkpoint with the full HEAD, pending one-file scope, prior test failure and next command. From a fresh installed Codex session on the existing provider, read only this checkpoint and the pinned pickup instructions. Run the pending test against a locally corrected fixture and proof of the allowed file, independently checking the resulting exit and patch. A mismatched HEAD or out-of-scope path blocks the resume before any check is run. The fault injection measures the installed CLI under synthetic provider input. The pickup probe uses a real model and a local fixture. Neither exercises automatic history compaction or a real provider context cap.

Validation uses two complete loopback runs, a syntax check, the existing portable bundle and adapter checks, and an independent check of Git HEAD, the allowed diff and the resumed test. Record the result and failure boundary in the verification guide, receipts and append-only decision log. The GitHub queue retains its authorized issue order and verified handoff condition.

Both loopback runs and the fresh native pickup are recorded in the [verification guide](c3-recovery-verification.md#context-window-rejection-and-checkpoint-pickup).

## Terminal usage and billing 429 responses

The clean fork worktree starts at `baca716c5a3ed5bee5b91cd30b2a698e74ff8af5`. The existing probe sends an unstructured rate-limit error, which can receive a turn retry if it carries `Retry-After`. A terminal usage or billing limit can arrive with the same HTTP status and a provider error code. The installed runtime may classify the two responses differently. Codex 0.169.0's pinned Responses error bridge maps `error.type=usage_limit_reached` and `error.code=insufficient_quota` to separate terminal errors. Its protocol error policy gives both terminal classes no retry. [Responses error mapping](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/codex-api/src/api_bridge.rs#L215-L257) · [Retry policy](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/protocol/src/error.rs#L418-L465)

Extend `scripts/pstack-recovery-probe.mjs` with one case for each structure. Include `Retry-After: 1` in each error, and serve a valid completion on a hypothetical second inference request. Require one HTTP 429 inference request, the appropriate terminal message classification, exit 1, and zero turn-completion signals. A retry that follows the generic rate-limit path must fail the corresponding fixture assertion. In the same run the existing generic advised 429 still requires a delayed second request and completion. Reuse ephemeral CLI mode, the local-only provider, the existing watchdog, and sanitized counters.

Run the completed ten-case probe twice, plus syntax, bundle and drift checks. A zero exit after a terminal quota, a second inference request, a leaked authorization header, or a missing native failure makes the affected run fail. The recorded queue guidance leaves the current operation pending when the provider limit terminates it. The existing native pickup evidence and the AAP legacy-run exercise cover resumption separately. This fixture supplies synthetic errors on loopback and measures the installed native CLI. Live quota events and real billed usage are outside this invocation. No provider settings or runtime defaults are changed.

Status. Both terminal quota variants and their controls passed in two runs. [Verification record](c3-recovery-verification.md#terminal-usage-and-billing-429-responses)
