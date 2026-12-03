# Codex provider failure and stall verification

On 2026-12-02 KST, Codex CLI 0.169.0 ran against a local Responses fixture on macOS arm64 and Node 24.19.0. The CLI used one request retry, one stream retry and a 700 ms stream idle limit for these runs. Each scenario started a separate ephemeral process. The probe supplied no credentials or tool calls. The fixture observed no authorization header and no process hit the 15 s watchdog.

```sh
node scripts/pstack-recovery-probe.mjs
```

The command checks the measured behavior on the installed client. It emits sanitized JSON and exits nonzero when observed statuses, terminal events or the control differ from the expected results. It counts catalog requests separately from Responses attempts. A successful turn requires the native completion event, fixture text and exit 0. The first two complete runs agreed on all seven cases. See the [design](c3-recovery-design.md), [receipts](c3-recovery-receipts.json) and [decision log](c3-recovery-decisions.tsv).

| Fixture response | Responses attempts | Native outcome |
| --- | --- | --- |
| Complete stream | 200 | Completed. |
| Temporary HTTP 503 | 503, 200 | Retried the request and completed. |
| HTTP 429 without retry advice | 429 | Exited 1 on the first response. A second request could have succeeded. |
| Temporary HTTP 429 with `Retry-After: 1` | 429, 200 | Retried after about one second and completed. |
| Persistent HTTP 429 with `Retry-After: 1` | 429, 429 | Retried once after about one second, then exited 1. |
| Temporary SSE stall | 200, 200 | Retried and completed. The first stream stayed idle until the client ended the attempt. |
| Persistent SSE stall | 200, 200 | Retried once, then exited 1 with a stream timeout. |

The 429 results follow two retry layers. The HTTP transport allows retries for 5xx and does not retry 429. For an otherwise unclassified 429, the API bridge preserves valid server advice and the turn can retry using its stream budget. The probe does not exercise structured quota, account or spend-limit errors. See the [provider builder](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/model-provider-info/src/lib.rs), [API bridge](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/codex-api/src/api_bridge.rs) and [turn retry policy](https://raw.githubusercontent.com/openai/codex/rust-v0.169.0/codex-rs/protocol/src/error.rs).

## Continue after a terminal provider error

Keep the exit condition open. Record the last verified HEAD, native session ID, terminal reason, retry advice when available and the first unfinished action in the local checkpoint. Append the decision with the pinned `show-me-your-work/scripts/log.sh`. Before continuing, verify the worktree and recheck the provider's availability or quota. Resume by the recorded ID and rerun the pending check. A failed or missing turn does not release the next queued task. See the [session recovery procedure](c3-native-verification.md#continue-a-local-task).

## Context-window rejection and checkpoint pickup

On 2026-12-03 KST two complete runs of the probe matched the expected result in all eight cases. The new case sends HTTP 200 and then the SSE event `response.failed` with error code `context_length_exceeded`. Codex CLI 0.169.0 reported a context-window error, exited 1 after one inference request, and emitted neither a completion marker nor `turn.completed`. A second request would have received a valid completion. Both runs ended before the controller deadline and sent no authorization header. The fixture shape follows the [pinned Codex SSE test](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/codex-api/src/sse/responses.rs#L1119-L1128).

The separate pickup rehearsal used an installed Codex session on its configured provider and bundle `792440e8a560a4a3f63748cdee70491ecd412982`. A disposable Git fixture recorded a failing baseline and a one-file pending patch. A fresh read-only `$poteto-mode` invocation read the checkpoint and the pinned Session pickup playbook. It confirmed the saved HEAD and `total.mjs` scope, then ran `node --test --test-reporter=tap total.test.mjs`. The native tool and an independent terminal each observed exit 0 and two passing tests. Git HEAD, the one allowed changed file and its digest agreed before and after. Separate scope checks rejected a stale expected HEAD and an unexpected untracked file.

For a terminal context-window error, keep the last verified revision, current patch scope and pending command in the checkpoint. Start a fresh authorized session in that worktree and verify those values before running the pending command. Use the completion predicate of the actual task to determine whether to advance. See the [follow-up receipts](c3-recovery-receipts.json) and [decision log](c3-recovery-decisions.tsv).

## Terminal usage and billing 429 responses

On 2026-12-03 KST the native Codex CLI 0.169.0 passed all ten loopback cases in two runs. The new 429 responses carried `Retry-After: 1` and either `error.type=usage_limit_reached` or `error.code=insufficient_quota`. Both controls would return successful SSE if the client sent a second request. The client made one inference request in each terminal case, exited 1, and emitted neither a completion event nor the fixture marker. The reported message identified the usage-limit or quota error. The generic advised 429 still retried once after the specified interval and completed its turn. [Sanitized receipts](c3-recovery-receipts.json) · [Pinned Codex error policy](https://github.com/openai/codex/blob/rust-v0.169.0/codex-rs/protocol/src/error.rs#L418-L465)

For a terminal quota response, retain the last verified checkpoint and the pending action. Record the terminal class and any provider retry information. Resume after the original billing or availability boundary has cleared and recheck the recorded HEAD before running the pending action. The fixture proves the native client's terminal response handling; live provider account exhaustion and a resume from that live failure remain unobserved.

## Live Antigravity provider observation

On 2026-12-03 KST, Antigravity CLI 1.5.21 ran one bounded prompt in sandboxed plan mode against the existing configured provider. In 8.41 seconds the CLI exited 0 and returned the expected marker in its native `event: result` record. The native stream contained no structured quota status or retry advice. This observation confirms the healthy live path for that invocation. The separate loopback tests above still supply the controlled 429 and retry evidence. An earlier Antigravity editor run stopped at a displayed personal usage limit before a tool ran. Its retained report does not identify an HTTP status or retry delay. [Live observation receipt](c3-wake-and-live-provider-receipt.json) · [Earlier editor result](https://github.com/dhs-shine/ai-assistant-platform/pull/116)

## Attention

The loopback runs used an installed CLI and injected provider responses. Automatic history compaction, a real provider context cap, live provider throttling, agy and Kilo retry behavior, unattended recovery after host loss, and green GitHub CI for the two pilot candidates remain open under [C3 #107](https://github.com/dhs-shine/ai-assistant-platform/issues/107).
