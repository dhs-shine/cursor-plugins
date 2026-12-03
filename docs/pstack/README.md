# P-stack compatibility bundle

The fork pins P-stack 0.15.46 and Cursor Team Kit 1.2.0 at upstream commit `792440e8a560a4a3f63748cdee70491ecd412982`. The bundle includes both plugins’ original MIT licenses, skills, scripts, references and assets. Cursor and Claude Code continue to use their marketplace installs. [Source lock](../../harness/pstack-source.json) · [Upstream revision](https://github.com/cursor/plugins/commit/792440e8a560a4a3f63748cdee70491ecd412982)

## Install and use

Run these commands from a full checkout of the fork with Node 22 or newer, Git and tar. Use a Git worktree path for project scope. Omit the path to use the current directory’s Git root. Use `--global` for the home directory or `--global /path/to/existing-directory` for a separate local directory.

```sh
node scripts/pstack-bundle.mjs install --project /path/to/worktree --dry-run
node scripts/pstack-bundle.mjs install --project /path/to/worktree
node scripts/pstack-bundle.mjs status --project /path/to/worktree
```

`status` reports the active `directory`, with `pstack/` and `cursor-team-kit/` inside it. For an explicit request to consult P-stack, give the assistant the absolute path to that release’s `pstack/skills/poteto-mode/SKILL.md` and state the scope of the task. Codex has a [project-local entry point](#codex). Antigravity and Kilo also have [project-local entry points](#antigravity-and-kilo). See the [compatibility matrix](compatibility.md) for the available client features and limits.

The project installation is local and appears as an untracked `.pstack-bundle/` directory. Keep it out of commits. The installer changes no Git ignore settings or agent configuration. Each linked worktree has its own installation.

## Codex

Install the project bundle first. Then register the explicit-only skill from a fork checkout containing the adapter. Keep that checkout available while the skill is installed.

```sh
node scripts/pstack-bundle.mjs install --project /path/to/worktree
node scripts/pstack-codex.mjs install /path/to/worktree
cd /path/to/worktree
codex '$poteto-mode Investigate the service startup in this checkout'
codex exec '$poteto-mode Investigate the service startup in this checkout'
```

In the Codex VS Code composer, type `$poteto` and choose **Poteto mode** before adding the task. Existing sessions may need a new chat to see the installed skill. The adapter resolves the active project bundle when invoked. Use the same installation steps in each linked worktree where you need it.

Remove the native entry with `node scripts/pstack-codex.mjs uninstall /path/to/worktree`. You can switch or remove the source bundle separately. The adapter refuses to replace an existing user skill. If you move the fork checkout, uninstall its entry first and reinstall from the new location. See [C1 verification](c1-verification.md) for the tested Codex builds and explicit invocation results.

## Antigravity and Kilo

From the fork checkout, install the verified bundle and register the entry for the client you use.

```sh
node scripts/pstack-bundle.mjs install --project /path/to/worktree
node scripts/pstack-client.mjs install antigravity /path/to/worktree
node scripts/pstack-client.mjs install antigravity-vscode /path/to/worktree
node scripts/pstack-client.mjs install kilo /path/to/worktree
```

In the worktree, select `/poteto-mode` in the Google Antigravity or Kilo VS Code panel, or in the corresponding terminal UI. Add the task after the selected command. Reload the VS Code window after adding or removing a skill if the extension still shows the previous catalog. For a noninteractive Antigravity turn, use `agy --sandbox -p '/poteto-mode …'`. Use your regular permissions and approve the inspected local bundle status command if your host asks. The plain-language request does not select the entry. Kilo uses the current provider and model, including an existing Vertex setup. Its noninteractive `run --command poteto-mode` form can stop when a tool call needs review.

If `/poteto-mode` is absent in the Google Antigravity VS Code extension after installation, open the extension’s project picker. If the intended worktree is not yet registered, choose **New Project** and select that exact folder. Select the project in the composer, check the current Git branch, then open the slash picker again. On extension 1.13.0, opening a VS Code folder showed its name in the composer before the project was registered. Registration loaded the workspace skill catalog with the existing installer output and permission settings. See [the VS Code project discovery check](c2-verification.md#vs-code-project-discovery).

The installer creates `.agents/skills.json` for `agy`, `.agent/skills/poteto-mode/SKILL.md` for the Google Antigravity VS Code extension, or `.kilo/commands/poteto-mode.md` for Kilo. Keep the fork checkout accessible while the entry is installed. The `agy` installer preserves existing discovery manifests. Add an entry pointing to the absolute path of `harness/antigravity/poteto-mode` if you maintain your own manifest. The Kilo installer preserves commands already occupying that name.

Use `node scripts/pstack-client.mjs uninstall antigravity /path/to/worktree` or substitute `antigravity-vscode` or `kilo` to remove the corresponding managed entry. See the [C2 design](c2-design.md) for the discovery paths and the [C2 verification record](c2-verification.md) for the tested clients.

## Continue and review a run

Use the [native recovery and independent review guide](c3-native-verification.md) to resume by session ID and tie review to the candidate commit. It includes the measured results for Codex, agy and Kilo Vertex.

See the [C3 sequential handoff verification](c3-handoff-verification.md) for the two-issue local replay, the detached reviews and the no-merge checks.

See the [C3 provider failure rehearsal](c3-recovery-verification.md) for measured Codex behavior on HTTP 429, retryable HTTP errors, stalled streams and context-window rejection with checkpoint pickup.

## Update, roll back, and remove

Run `install` from the checkout containing the new source lock. Installing the active revision twice leaves its state intact. An update retains the prior version, and `rollback` swaps the active and previous revisions. Use `--dry-run` with any of the commands that change an installation.

```sh
node scripts/pstack-bundle.mjs install --project /path/to/worktree
node scripts/pstack-bundle.mjs rollback --project /path/to/worktree
node scripts/pstack-bundle.mjs uninstall --project /path/to/worktree
```

A conflict, unexpected file, or modified payload blocks changes so it can be examined in place. If a process was interrupted and an empty `.pstack-bundle.lock` remains, confirm the writer has exited before removing that lock with `rmdir`. A leftover `.pstack-bundle-stage-*` directory is a temporary export or interrupted removal. Its contents can be inspected separately from the active installation.

## Generate and verify

Choose a fresh destination whose parent directory already exists. Export uses files from the pinned Git commit, verifies their Git blob hashes and executable bits, then seals the bundle. The same pin produces identical file contents and executable bits. `verify` checks the package’s recorded digest for local drift. Git provenance is checked at generation time.

```sh
node scripts/pstack-bundle.mjs check
node scripts/pstack-bundle.mjs generate /path/to/new/bundle
node scripts/pstack-bundle.mjs verify /path/to/new/bundle
```

## Sync from upstream

1. Fetch the specific revision from [cursor/plugins](https://github.com/cursor/plugins) and inspect changes to `pstack/` and `cursor-team-kit/`, including license, plugin version, skills, references, executables and tool aliases.
2. Bring those two trees into the fork while retaining the original commit in Git history. Update `harness/pstack-source.json` using the full upstream commit, the two tree IDs from `git rev-parse <commit>:<directory>`, and the two manifest versions. The bundle command checks that the committed fork trees match the lock. Extend the license check if upstream changes its license.
3. Regenerate Claude Code with `node scripts/generate-pstack-harness-trees.mjs`. The generator owns `harness/pstack/`. Keep the fork’s compatibility docs and any host-specific overlays outside the upstream trees.
4. Run `node scripts/pstack-bundle.mjs check`, `node --test scripts/pstack-bundle.test.mjs`, `node scripts/generate-pstack-harness-trees.mjs --check`, `node scripts/check-pstack-docs.mjs` and the existing plugin workflow. Compare two exports and exercise the install/update/rollback path before using a new pin.

Relative paths between the two shipped directories are preserved. A reference to an external repository, an unbundled repository directory, or an upstream URL on `main` still depends on that external source. The portable release leaves Cursor-specific frontmatter and tools intact for the host adapter to interpret.
