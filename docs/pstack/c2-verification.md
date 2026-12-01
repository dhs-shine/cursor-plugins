# Antigravity and Kilo entry point verification

Measured on Apple Silicon macOS on 2026-12-01. The test worktrees contained a Node CLI that printed `godo morning` and a test expecting `good morning\n`. Each test used the original bundle at `792440e8a560a4a3f63748cdee70491ecd412982`. Prompts allowed a local edit to `greet.mjs` and local verification. They authorized no other edits, commits, network tools, or subagents.

## Antigravity CLI 1.5.18

- In a disposable Git workspace, the native explicit-only skill loaded through `.agents/skills.json`. `agy --sandbox --mode plan -p '/pstack-fixture Say hello'` returned the marker from the skill. The ordinary greeting omitted it.
- In the actual adapter fixture, the stream showed the verified bundle status call and reads of the original router and `playbooks/bug-fix.md`. The first attempt in accept-edits mode needed terminal approval. The controlled rerun used the CLI's existing terminal sandbox and a session-only `toolPermission=proceed-in-sandbox` setting. The explicit turn exceeded its print time limit, then completed via native `--resume`. The original CLI output and `node --test` passed. The plain-language control completed without resolving the bundle or reading the playbook.
- Reproduce with `agy --sandbox --mode accept-edits --print-timeout 100s --output-format stream-json -p '/poteto-mode <task>'`. Use the current permissions. If a bounded headless turn stops before completion, preserve its conversation ID from the event stream and resume with the same permissions.

## Kilo 7.8.40 with Vertex AI

- The bundled CLI loaded the command template under `.kilo/commands`. `kilo run --command pstack-fixture` returned the test marker through `google-vertex/gemini-3.1-flash-lite` using existing ADC credentials. The provider configuration was scoped to the fixture.
- A noninteractive turn using the real adapter surfaced a request to approve the external bundle status command and exited without bypassing that request. The full terminal UI expanded `/poteto-mode`, resolved the verified release, read the original router and Bug fix playbook, and changed only `greet.mjs`. Scoped commands were approved once inside that fixture. The original CLI check changed from `godo morning` to `good morning` and `node --test` passed. An ordinary request edited the fixture without a bundle status call or playbook read. The managed entry adds no permission rules.

## Editor acceptance

- **Kilo VS Code extension 7.8.40.** The project slash picker listed `/poteto-mode`. The selected command ran on the fixture's Vertex-configured Gemini 3.1 Flash Lite, resolved the active bundle and read the original `investigation.md`. The tool trace showed the failing test and the exact mismatch, and the fixture stayed unchanged. A fresh session with the ordinary request ran the same test and diagnosed the same typo without opening P-stack.
- **Standalone Antigravity IDE 2.8.0.** The signed build opened the test workspace. The first attempt froze the agent composer. After reopening, the slash picker returned **No matching results** for `/poteto` with the same workspace manifest that succeeded in agy. Standalone command registration and full editor acceptance remain tracked in [#106](https://github.com/dhs-shine/ai-assistant-platform/issues/106).
