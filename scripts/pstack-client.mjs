#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../", import.meta.url));
const bundleScript = join(source, "scripts/pstack-bundle.mjs");
const antigravitySkill = join(source, "harness/antigravity/poteto-mode");
const registrationPaths = {
  antigravity: ".agents/skills.json",
  "antigravity-vscode": ".agent/skills/poteto-mode/SKILL.md",
  kilo: ".kilo/commands/poteto-mode.md",
};

function contentFor(client) {
  if (client === "antigravity") {
    return JSON.stringify({ entries: [{ path: antigravitySkill }] }, null, 2) + "\n";
  }
  const command = "node '" + bundleScript.replaceAll("'", "'\\''") + "' status --project";
  if (client === "antigravity-vscode") {
    const template = readFileSync(join(antigravitySkill, "SKILL.md"), "utf8");
    const sourceCommand = 'node "<absolute skill directory>/../../../scripts/pstack-bundle.mjs" status --project';
    if (!template.includes(sourceCommand)) {
      throw new Error("The Antigravity skill template is missing its bundle status command");
    }
    return template.replace(sourceCommand, () => command);
  }
  const template = readFileSync(join(source, "harness/kilo/poteto-mode.md"), "utf8");
  return template.replace("{{bundle-status}}", () => command);
}

function verifyBundle(project) {
  let result;
  try {
    result = execFileSync(process.execPath, [bundleScript, "status", "--project", project], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    throw new Error(error.stderr?.trim() || error.message);
  }
  if (!JSON.parse(result).directory) {
    throw new Error("No active project bundle. Run pstack-bundle.mjs install --project first.");
  }
}

function publish(entry, content) {
  const parent = dirname(entry);
  mkdirSync(parent, { recursive: true });
  const temporary = mkdtempSync(join(parent, ".pstack-stage-"));
  try {
    const staged = join(temporary, "entry");
    writeFileSync(staged, content, { flag: "wx" });
    linkSync(staged, entry);
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

function manageEntry([action, client, directory = ".", ...extra]) {
  if (!["install", "uninstall"].includes(action) || !Object.hasOwn(registrationPaths, client) ||
      extra.length || directory.startsWith("-")) {
    throw new Error("Usage: node scripts/pstack-client.mjs install|uninstall antigravity|antigravity-vscode|kilo [project-path]");
  }
  const project = execFileSync("git", ["-C", directory, "rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim();
  const relative = registrationPaths[client];
  const entry = join(project, relative);
  let parent = project;
  for (const part of dirname(relative).split("/")) {
    parent = join(parent, part);
    const stat = lstatSync(parent, { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) {
      throw new Error("Expected a real directory at " + parent);
    }
  }

  const stat = lstatSync(entry, { throwIfNoEntry: false });
  const content = contentFor(client);
  if (stat && (!stat.isFile() || readFileSync(entry, "utf8") !== content)) {
    throw new Error("Existing client configuration preserved at " + entry);
  }

  if (action === "install") {
    verifyBundle(project);
    if (stat) return { entry, changed: false };
    publish(entry, content);
    return { entry, changed: true };
  }
  if (stat) unlinkSync(entry);
  return { entry, changed: Boolean(stat) };
}

try {
  console.log(JSON.stringify(manageEntry(process.argv.slice(2))));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
