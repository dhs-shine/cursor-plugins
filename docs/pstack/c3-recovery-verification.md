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

## Attention

The run used an installed CLI and injected HTTP responses from a loopback provider. Live provider throttling, agy and Kilo retry behavior, unattended recovery after host loss, and new operator-designated GitHub work remain open under [C3 #107](https://github.com/dhs-shine/ai-assistant-platform/issues/107).
