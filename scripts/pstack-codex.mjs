#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, readlinkSync, symlinkSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundlePaths } from "../harness/codex/poteto-mode/bundle-paths.mjs";

const overlay = fileURLToPath(new URL("../harness/codex/poteto-mode", import.meta.url));

function manageEntry([action, directory = ".", ...extra]) {
  if (!["install", "uninstall"].includes(action) || extra.length || directory.startsWith("-")) {
    throw new Error("Usage: node scripts/pstack-codex.mjs install|uninstall [project-path]");
  }
  const project = execFileSync("git", ["-C", directory, "rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim();

  const parent = join(project, ".codex/skills");
  const entry = join(parent, "poteto-mode");
  for (const path of [join(project, ".codex"), parent]) {
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) {
      throw new Error("Expected a real directory at " + path);
    }
  }

  const existing = lstatSync(entry, { throwIfNoEntry: false });
  if (existing && (!existing.isSymbolicLink() || readlinkSync(entry) !== overlay)) {
    throw new Error("Existing Codex skill at " + entry + " belongs to another installation");
  }

  if (action === "install") {
    bundlePaths(project);
    if (existing) return { entry, changed: false };
    mkdirSync(parent, { recursive: true });
    symlinkSync(overlay, entry, "dir");
    return { entry, changed: true };
  }
  if (existing) unlinkSync(entry);
  return { entry, changed: Boolean(existing) };
}

try {
  console.log(JSON.stringify(manageEntry(process.argv.slice(2))));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
