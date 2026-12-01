import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  rmSync, statSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const source = fileURLToPath(new URL("../", import.meta.url));
const script = "scripts/pstack-bundle.mjs";
const lockfile = "harness/pstack-source.json";
const upstream = "https://github.com/cursor/plugins";

function git(directory, ...args) {
  return execFileSync("git", ["-C", directory, "-c", "user.name=Bundle Tests", "-c", "user.email=fixture@example.test", ...args], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function write(root, path, content, mode = 0o644) {
  const file = join(root, path);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
  chmodSync(file, mode);
}

function run(root, ...args) {
  return spawnSync(process.execPath, [join(root, script), ...args], { cwd: root, encoding: "utf8" });
}

function success(root, ...args) {
  const result = run(root, ...args);
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return result.stdout.trim();
}

function failure(root, expected, ...args) {
  const result = run(root, ...args);
  assert.equal(result.status, 1, result.stdout || result.error?.message);
  assert.match(result.stderr, expected);
}

function temporary(t) {
  const directory = mkdtempSync(join(tmpdir(), "pstack-c0-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function createRelease(root, version) {
  write(root, "pstack/plugin.json", JSON.stringify({ version, license: "MIT" }));
  write(root, "pstack/LICENSE", "MIT P-stack fixture");
  write(root, "pstack/skills/poteto-mode/SKILL.md", "See [example](example.sh).");
  write(root, "pstack/skills/poteto-mode/example.sh", "#!/bin/sh\nexit 0\n", 0o755);
  write(root, "cursor-team-kit/.cursor-plugin/plugin.json", '{"version":"1.0.0","license":"MIT"}');
  write(root, "cursor-team-kit/LICENSE", "MIT Team Kit fixture");
  git(root, "add", "cursor-team-kit", "pstack");
  git(root, "commit", "-qm", `Source ${version}`);
  const revision = git(root, "rev-parse", "HEAD");
  const components = {
    pstack: { tree: git(root, "rev-parse", "HEAD:pstack"), version },
    "cursor-team-kit": { tree: git(root, "rev-parse", "HEAD:cursor-team-kit"), version: "1.0.0" },
  };
  write(root, lockfile, JSON.stringify({ upstream, revision, components }));
  return revision;
}

function fixture(t) {
  const root = temporary(t);
  mkdirSync(join(root, "scripts"));
  copyFileSync(join(source, script), join(root, script));
  git(root, "init", "-q");
  return root;
}

function status(root, ...scope) {
  return JSON.parse(success(root, "status", ...scope));
}

test("the real pinned export is repeatable and detects contents or mode drift", (t) => {
  const directory = temporary(t);
  const first = join(directory, "first");
  const second = join(directory, "second");
  success(source, "check");
  success(source, "generate", first);
  success(source, "generate", second);
  const seal = readFileSync(join(first, "bundle.json"), "utf8");
  assert.equal(seal, readFileSync(join(second, "bundle.json"), "utf8"));
  assert.equal(readFileSync(join(first, "pstack/LICENSE"), "utf8"), readFileSync(join(source, "pstack/LICENSE"), "utf8"));
  assert.equal(readFileSync(join(first, "cursor-team-kit/LICENSE"), "utf8"), readFileSync(join(source, "cursor-team-kit/LICENSE"), "utf8"));
  success(source, "verify", first);
  failure(source, /already exists/, "generate", first);
  const executable = join(first, "pstack/skills/show-me-your-work/scripts/log.sh");
  assert.ok(statSync(executable).mode & 0o111);
  chmodSync(executable, 0o644);
  failure(source, /drift/, "verify", first);
  const altered = JSON.parse(seal);
  altered.components.pstack.version = "0.0.0";
  write(second, "bundle.json", JSON.stringify(altered));
  failure(source, /drift/, "verify", second);
  write(second, "bundle.json", seal);
  write(second, "pstack/LICENSE", "edited");
  failure(source, /drift/, "verify", second);
});

test("dry-run, install, update, rollback and remove are isolated across scopes and worktrees", (t) => {
  const root = fixture(t);
  const global = temporary(t);
  const localScope = ["--project", root];
  const globalScope = ["--global", global];
  const first = createRelease(root, "1.0.0");
  const linked = join(temporary(t), "linked");
  git(root, "worktree", "add", "--detach", linked, "HEAD");
  write(root, ".agents/skills/existing/SKILL.md", "preserve this");
  write(global, ".codex/config.toml", "preserve this too");

  success(root, "install", ...localScope, "--dry-run");
  assert.equal(existsSync(join(root, ".pstack-bundle")), false);
  success(root, "install", ...localScope);
  const original = status(root, ...localScope);
  assert.equal(original.active, first);
  assert.equal(readFileSync(join(original.directory, "pstack/skills/poteto-mode/SKILL.md"), "utf8"), "See [example](example.sh).");
  success(root, "install", ...localScope);
  assert.deepEqual(status(root, ...localScope), original);
  success(root, "install", ...globalScope);
  success(root, "install", "--project", join(linked, "pstack"));
  assert.equal(status(root, "--project", linked).active, first);

  const second = createRelease(root, "1.0.1");
  success(root, "install", ...localScope, "--dry-run");
  assert.deepEqual(status(root, ...localScope), original);
  success(root, "install", ...localScope);
  assert.equal(status(root, ...localScope).active, second);
  success(root, "rollback", ...localScope, "--dry-run");
  assert.equal(status(root, ...localScope).active, second);
  success(root, "rollback", ...localScope);
  assert.equal(status(root, ...localScope).active, first);
  assert.equal(status(root, ...localScope).previous, second);
  assert.equal(status(root, ...globalScope).active, first);
  assert.equal(status(root, "--project", linked).active, first);
  success(root, "uninstall", ...localScope, "--dry-run");
  assert.equal(status(root, ...localScope).active, first);
  success(root, "uninstall", ...localScope);
  success(root, "uninstall", ...localScope);
  assert.equal(status(root, ...localScope).active, null);
  assert.equal(readFileSync(join(root, ".agents/skills/existing/SKILL.md"), "utf8"), "preserve this");
  assert.equal(readFileSync(join(global, ".codex/config.toml"), "utf8"), "preserve this too");
  assert.equal(existsSync(join(global, ".agents")), false);
  assert.equal(existsSync(join(linked, ".agents")), false);
  success(root, "uninstall", ...globalScope);
  success(root, "uninstall", "--project", linked);
});

test("an interrupted writer, a collision or modified data is preserved", (t) => {
  const root = fixture(t);
  const global = temporary(t);
  const scope = ["--global", global];
  const managed = join(global, ".pstack-bundle");
  createRelease(root, "1.0.0");
  mkdirSync(`${managed}.lock`);
  failure(root, /lock/, "install", ...scope);
  assert.ok(existsSync(`${managed}.lock`));
  rmSync(`${managed}.lock`, { recursive: true });
  mkdirSync(join(managed, "releases"), { recursive: true });
  failure(root, /unrecognized/, "install", ...scope);
  assert.ok(existsSync(join(managed, "releases")));
  rmSync(managed, { recursive: true });
  symlinkSync(root, managed);
  failure(root, /unrecognized/, "install", ...scope);
  rmSync(managed);
  success(root, "install", ...scope);
  const installed = status(root, ...scope);
  write(installed.directory, "pstack/custom.txt", "user data");
  failure(root, /drift/, "uninstall", ...scope);
  failure(root, /drift/, "install", ...scope);
  assert.equal(readFileSync(join(installed.directory, "pstack/custom.txt"), "utf8"), "user data");
});

test("pin mismatch and dirty source fail before publishing", (t) => {
  const root = fixture(t);
  const release = createRelease(root, "1.0.0");
  const destination = join(temporary(t), "out");
  const pin = JSON.parse(readFileSync(join(root, lockfile), "utf8"));
  write(root, lockfile, JSON.stringify({ ...pin, revision: "0".repeat(40) }));
  failure(root, /pinned revision/, "generate", destination);
  write(root, lockfile, JSON.stringify(pin));
  write(root, "pstack/LICENSE", "dirty");
  failure(root, /source drift/, "generate", destination);
  git(root, "add", "pstack/LICENSE");
  git(root, "commit", "-qm", "Unpinned source");
  failure(root, /source drift/, "generate", destination);
  assert.equal(existsSync(destination), false);
  git(root, "restore", "--source", release, "--staged", "--worktree", "--", "pstack");
  git(root, "commit", "-qm", "Restore source");
  success(root, "generate", destination);
});
