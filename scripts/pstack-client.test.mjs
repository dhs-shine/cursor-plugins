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
const vscodeSkill = ".agent/skills/poteto-mode/SKILL.md";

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

test("registers client entries without putting the router in shared skill discovery", (t) => {
  const project = fixture(t);
  fail(/no active project bundle/i, "install", "antigravity", project);
  fail(/no active project bundle/i, "install", "kilo", project);
  fail(/no active project bundle/i, "install", "antigravity-vscode", project);
  assert.equal(existsSync(join(project, manifest)), false);
  assert.equal(existsSync(join(project, command)), false);
  assert.equal(existsSync(join(project, vscodeSkill)), false);
  pass(bundle, "install", "--project", project);

  const nested = join(project, "nested");
  mkdirSync(nested);
  assert.equal(pass(installer, "install", "antigravity", nested).changed, true);
  assert.equal(pass(installer, "install", "kilo", nested).changed, true);
  assert.equal(pass(installer, "install", "antigravity-vscode", nested).changed, true);
  assert.equal(pass(installer, "install", "antigravity", project).changed, false);
  assert.equal(pass(installer, "install", "kilo", project).changed, false);
  assert.equal(pass(installer, "install", "antigravity-vscode", project).changed, false);

  const { entries } = JSON.parse(readFileSync(join(project, manifest), "utf8"));
  assert.equal(entries.length, 1);
  assert.match(readFileSync(join(entries[0].path, "SKILL.md"), "utf8"), /disable-model-invocation: true/);
  const rendered = readFileSync(join(project, command), "utf8");
  assert.match(rendered, /pstack-bundle\.mjs' status --project/);
  assert.doesNotMatch(rendered, /\{\{bundle-status\}\}/);
  assert.equal(existsSync(join(project, ".agents/skills")), false);
  assert.equal(existsSync(join(project, ".codex")), false);

  const editorEntry = readFileSync(join(project, vscodeSkill), "utf8");
  assert.match(editorEntry, /disable-model-invocation: true/);
  assert.doesNotMatch(editorEntry, /<absolute skill directory>/);
  const statusCommand = editorEntry.split("\n").map((line) => line.trim()).find((line) => line.startsWith("node "));
  assert.ok(statusCommand, "The extension skill supplies an executable bundle status command");
  const active = pass(bundle, "status", "--project", project);
  const output = execFileSync("sh", ["-c", statusCommand], { cwd: nested, encoding: "utf8" });
  assert.deepEqual(JSON.parse(output), active);

  const corrupt = join(active.directory, "pstack/LICENSE");
  writeFileSync(corrupt, "modified");
  fail(/drift/i, "install", "kilo", project);
  fail(/drift/i, "install", "antigravity-vscode", project);
  assert.equal(pass(installer, "uninstall", "antigravity", project).changed, true);
  assert.equal(existsSync(join(project, command)), true);
  assert.equal(pass(installer, "uninstall", "antigravity-vscode", project).changed, true);
  assert.equal(pass(installer, "uninstall", "antigravity-vscode", project).changed, false);
  assert.equal(pass(installer, "uninstall", "kilo", project).changed, true);
  assert.equal(pass(installer, "uninstall", "kilo", project).changed, false);
});

test("keeps pre-existing manifests, commands, and shared symlink targets intact", (t) => {
  const project = fixture(t);
  mkdirSync(join(project, ".agents"));
  mkdirSync(join(project, ".kilo/commands"), { recursive: true });
  mkdirSync(join(project, ".agent/skills/poteto-mode"), { recursive: true });
  writeFileSync(join(project, manifest), '{"entries":[{"path":"tools/team-skills"}]}');
  writeFileSync(join(project, command), "Existing local command");
  writeFileSync(join(project, vscodeSkill), "Existing VS Code skill");
  fail(/preserved/i, "install", "antigravity", project);
  fail(/preserved/i, "uninstall", "kilo", project);
  fail(/preserved/i, "install", "antigravity-vscode", project);
  fail(/preserved/i, "uninstall", "antigravity-vscode", project);
  assert.match(readFileSync(join(project, manifest), "utf8"), /tools\/team-skills/);
  assert.equal(readFileSync(join(project, command), "utf8"), "Existing local command");
  assert.equal(readFileSync(join(project, vscodeSkill), "utf8"), "Existing VS Code skill");

  rmSync(join(project, ".kilo"), { recursive: true });
  symlinkSync(join(project, "other-config"), join(project, ".kilo"));
  fail(/real directory/i, "uninstall", "kilo", project);
});
