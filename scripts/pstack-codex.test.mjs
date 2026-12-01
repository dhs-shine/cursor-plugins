import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync,
  realpathSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../", import.meta.url));
const installer = join(source, "scripts/pstack-codex.mjs");
const bundle = join(source, "scripts/pstack-bundle.mjs");
const entry = ".codex/skills/poteto-mode";

function git(project, ...args) {
  execFileSync("git", [
    "-C", project, "-c", "user.name=C1 Test", "-c", "user.email=fixture@example.test", ...args,
  ], { stdio: "pipe" });
}

function run(script, ...args) {
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

function success(script, ...args) {
  const result = run(script, ...args);
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return JSON.parse(result.stdout);
}

function failure(script, message, ...args) {
  const result = run(script, ...args);
  assert.equal(result.status, 1, result.stdout || result.error?.message);
  assert.match(result.stderr, message);
}

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "pstack-c1-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const project = join(root, "project with spaces");
  mkdirSync(project);
  git(project, "init", "-q");
  git(project, "commit", "--allow-empty", "-qm", "Fixture");
  return { root, project, link: join(project, entry) };
}

test("installs only the Codex entry in an opted-in worktree and resolves the verified source", (t) => {
  const { root, project, link } = fixture(t);
  const other = join(root, "linked");
  git(project, "worktree", "add", "--detach", other, "HEAD");
  const nested = join(other, "nested");
  mkdirSync(nested);

  failure(installer, /No active project P-stack bundle/, "install", nested);
  assert.equal(existsSync(join(other, ".codex")), false);
  success(bundle, "install", "--project", nested);
  assert.equal(existsSync(join(other, ".codex")), false);

  const first = success(installer, "install", nested);
  assert.equal(first.entry, join(other, entry));
  assert.equal(first.changed, true);
  assert.equal(success(installer, "install", other).changed, false);
  assert.equal(existsSync(link), false);
  assert.equal(existsSync(join(other, ".agents")), false);
  assert.match(readFileSync(join(first.entry, "agents/openai.yaml"), "utf8"),
    /allow_implicit_invocation: false/);

  const resolver = join(first.entry, "bundle-paths.mjs");
  const paths = success(resolver, nested);
  const active = success(bundle, "status", "--project", other);
  assert.equal(paths.revision, active.active);
  assert.equal(paths.router, join(active.directory, "pstack/skills/poteto-mode/SKILL.md"));
  assert.ok(existsSync(join(paths.pstack, "skills/poteto-mode/playbooks/bug-fix.md")));
  assert.ok(existsSync(join(paths.teamKit, "skills/control-cli/SKILL.md")));

  const router = readFileSync(paths.router, "utf8");
  writeFileSync(paths.router, "local edit");
  failure(resolver, /Bundle drift/i, nested);
  writeFileSync(paths.router, router);
  success(bundle, "uninstall", "--project", other);
  failure(resolver, /No active project P-stack bundle/, nested);
  assert.equal(success(installer, "uninstall", nested).changed, true);
  assert.equal(success(installer, "uninstall", nested).changed, false);
});

test("preserves user entries, foreign links and symlinked parent paths", (t) => {
  const { root, project, link } = fixture(t);
  mkdirSync(join(project, ".codex/skills"), { recursive: true });
  const missing = join(root, "foreign");
  symlinkSync(missing, link);
  failure(installer, /existing Codex skill/i, "install", project);
  failure(installer, /existing Codex skill/i, "uninstall", project);
  assert.equal(readlinkSync(link), missing);

  rmSync(link);
  mkdirSync(link);
  writeFileSync(join(link, "SKILL.md"), "personal skill");
  failure(installer, /existing Codex skill/i, "uninstall", project);
  assert.equal(readFileSync(join(link, "SKILL.md"), "utf8"), "personal skill");

  const foreign = join(root, "foreign-skills");
  mkdirSync(foreign);
  const skills = join(project, ".codex/skills");
  rmSync(skills, { recursive: true });
  symlinkSync(foreign, skills);
  failure(installer, /real directory/i, "uninstall", project);
  assert.equal(readlinkSync(skills), foreign);
});
