import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const installer = join(root, "scripts/pstack-client.mjs");
const bundle = join(root, "scripts/pstack-bundle.mjs");
const manifest = ".agents/skills.json";
const command = ".kilo/commands/poteto-mode.md";

function fixture(t) {
  const project = mkdtempSync(join(tmpdir(), "pstack C2 "));
  t.after(() => rmSync(project, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", project], { stdio: "pipe" });
  return project;
}

function run(file, ...args) {
  return spawnSync(process.execPath, [file, ...args], { encoding: "utf8" });
}

function pass(file, ...args) {
  const result = run(file, ...args);
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return JSON.parse(result.stdout);
}

function fail(pattern, ...args) {
  const result = run(installer, ...args);
  assert.equal(result.status, 1, result.stdout || result.error?.message);
  assert.match(result.stderr, pattern);
}

test("registers both native entries without putting the router in shared skill discovery", (t) => {
  const project = fixture(t);
  fail(/no active project bundle/i, "install", "antigravity", project);
  fail(/no active project bundle/i, "install", "kilo", project);
  assert.equal(existsSync(join(project, manifest)), false);
  assert.equal(existsSync(join(project, command)), false);
  pass(bundle, "install", "--project", project);

  const nested = join(project, "nested");
  mkdirSync(nested);
  assert.equal(pass(installer, "install", "antigravity", nested).changed, true);
  assert.equal(pass(installer, "install", "kilo", nested).changed, true);
  assert.equal(pass(installer, "install", "antigravity", project).changed, false);
  assert.equal(pass(installer, "install", "kilo", project).changed, false);

  const { entries } = JSON.parse(readFileSync(join(project, manifest), "utf8"));
  assert.equal(entries.length, 1);
  assert.match(readFileSync(join(entries[0].path, "SKILL.md"), "utf8"), /disable-model-invocation: true/);
  const rendered = readFileSync(join(project, command), "utf8");
  assert.match(rendered, /pstack-bundle\.mjs' status --project/);
  assert.doesNotMatch(rendered, /\{\{bundle-status\}\}/);
  assert.equal(existsSync(join(project, ".agents/skills")), false);
  assert.equal(existsSync(join(project, ".codex")), false);

  const corrupt = join(pass(bundle, "status", "--project", project).directory, "pstack/LICENSE");
  writeFileSync(corrupt, "modified");
  fail(/drift/i, "install", "kilo", project);
  assert.equal(pass(installer, "uninstall", "antigravity", project).changed, true);
  assert.equal(existsSync(join(project, command)), true);
  assert.equal(pass(installer, "uninstall", "kilo", project).changed, true);
  assert.equal(pass(installer, "uninstall", "kilo", project).changed, false);
});

test("keeps pre-existing manifests, commands, and shared symlink targets intact", (t) => {
  const project = fixture(t);
  mkdirSync(join(project, ".agents"));
  mkdirSync(join(project, ".kilo/commands"), { recursive: true });
  writeFileSync(join(project, manifest), '{"entries":[{"path":"tools/team-skills"}]}');
  writeFileSync(join(project, command), "Existing local command");
  fail(/preserved/i, "install", "antigravity", project);
  fail(/preserved/i, "uninstall", "kilo", project);
  assert.match(readFileSync(join(project, manifest), "utf8"), /tools\/team-skills/);
  assert.equal(readFileSync(join(project, command), "utf8"), "Existing local command");

  rmSync(join(project, ".kilo"), { recursive: true });
  symlinkSync(join(project, "other-config"), join(project, ".kilo"));
  fail(/real directory/i, "uninstall", "kilo", project);
});
