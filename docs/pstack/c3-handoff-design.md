# C3 sequential local handoff rehearsal

Status **Verified locally**. [Verification record](c3-handoff-verification.md). Tracking: [C3 #107](https://github.com/dhs-shine/ai-assistant-platform/issues/107).

## Current state and scope

The clean documentation worktree starts at cursor-plugins main `d080f3e934bbd84cd37e95bf242850de9dcc73a5` (PR #5). The [native rehearsal](c3-native-verification.md) covered local client resume and rejection of an old review after HEAD changed. It left the two-work handoff untested. The AAP checkout has an unrelated in-progress L01 change and is outside this rehearsal.

The pinned `pstack/skills/poteto-mode/playbooks/autopilot-stack.md` stops at verified handoff and uses `autopilot-full.md` for the other steps. The full playbook uses Cursor cloud owners and a forge PR. The compatibility bundle does not port that coordinator. Running the available steps through local Git and native CLI, using the original decision log, is enough to check the handoff behavior locally. A new runner or hosted queue would add an execution surface before a need for it had been established.

## Worklist and observed gaps

Use the two closed GitHub issues below to rehearse an ordered local handoff with existing, reviewable patches. Read their current titles, bodies, states and comment count from GitHub before replay. The issues share the C0 bundle and C2 uses design lessons from C1. The two selected slices have a pre-existing base and disjoint adapter source paths. The second base already contains the original C1 patch. No slice depends on the first rehearsal handoff applying or merging.

| Order | Issue and slice | Pre-fix base | Existing fix | Observable gap |
| --- | --- | --- | --- | --- |
| 1 | [#105](https://github.com/dhs-shine/ai-assistant-platform/issues/105) Codex registration | `05c1d16c77c846ca72af75273f39eb9810b59d37` | `697bd018ef7a8308c981e61859713b154de6cdc7` | The bundle installs, but `scripts/pstack-codex.mjs` does not register a project-local Codex skill because the installer is absent. |
| 2 | [#106](https://github.com/dhs-shine/ai-assistant-platform/issues/106) Google Antigravity VS Code extension registration | `54cc8cdf5d8a1bda7855e2e46b9ee4af057f1d29` | `a36035174b9b9d1a70e0af321bdb733f1295f392` | The bundle installs, but `scripts/pstack-client.mjs install antigravity-vscode` rejects the client. The existing agy CLI registration is a separate entry point. |

Both tests first install and inspect the same pinned bundle on the historical base. This rules out an absent or changed bundle as the cause of the two baseline failures. For the Codex positive control, `scripts/pstack-codex.mjs` must create the entry with an explicit-only policy; `harness/codex/poteto-mode/bundle-paths.mjs` must resolve the active pin. For the extension, `scripts/pstack-client.mjs` must render `.agent/skills/poteto-mode/SKILL.md`; the resulting status command must report that exact pin. The adapter suites must also preserve existing user entries. Client-specific prior live editor evidence is linked from [C1](c1-verification.md) and [C2](c2-verification.md).

## Run and handoff

1. Create a private scratch clone from the fork and remove its copied origin. Keep its integration branch at the starting main SHA. Create one worktree with its own branch per item. Start worktree 2 only after item 1 has a reviewed handoff.
2. On the pinned base, run the bundle status and adapter probe against a disposable project. Record the expected failure and prove no entry was created. Replay the known fix using `git cherry-pick -x`. Require a clean checkout and the same tree as the original fix. Compare the actual changed paths and preserve the full replay SHA.
3. Run the same adapter probe on the replay plus its original `node --test scripts/pstack-*.test.mjs` suite for the touched adapter. Run an independent Gemini review from a separate detached worktree for each replay HEAD. The reviewer reads the changed code, reruns the focused suite and checks that its checkout is clean and still at the same HEAD. The controller checks the observed tool calls and rechecks the candidate SHA before handing it off.
4. Deliver a local Git bundle per item, verified by Git. Record the base, replay HEAD, test totals and review verdict. Append decision rows via the pinned `pstack/skills/show-me-your-work/scripts/log.sh`. Keep raw logs and conversation IDs in the private scratch directory. Save only sanitized receipts and the decision trail in the documentation worktree.
5. Verify that the scratch clone has no remote, the trunk SHA is unchanged, neither commit is reachable from trunk, and both work branches have zero merge commits relative to their bases. Refresh main read-only if checking the current remote state. The two work branches stop at local handoff without a PR or GitHub Actions verdict.

## Failure handling and validation

Stop on mismatched issue metadata, missing base/fix, an unexpected baseline exit, an unexpected dirty path, changed HEAD, failed verification or an unconfirmed reviewer result. The second item waits for a verified first item. Save failure evidence and resume the same branch from the last verified step. A later candidate HEAD needs its own tests and review. Recovery is confined to this scratch clone; reruns create a fresh clone. The source bundle does not change, so no migration or rollout is needed.

Exit condition: two ordered, tested and independently reviewed bundle handoffs with verified SHA identity, a decision trail and a local no-merge proof. This rehearsal uses closed work and local Git. C3's live gate for operator-designated new work on GitHub, remote CI, host loss and provider rate limiting still requires evidence.
