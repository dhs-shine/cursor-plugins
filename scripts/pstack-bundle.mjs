#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync,
  renameSync, rmSync, rmdirSync, writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../", import.meta.url));
const pinPath = join(source, "harness", "pstack-source.json");
const upstream = "https://github.com/cursor/plugins";
const manifests = {
  pstack: "pstack/plugin.json",
  "cursor-team-kit": "cursor-team-kit/.cursor-plugin/plugin.json",
};
const components = Object.keys(manifests);
const revisionId = /^[0-9a-f]{40}$/;
const rootName = ".pstack-bundle";
const bundleFile = "bundle.json";
const stateFile = "state.json";
const usage = [
  "node scripts/pstack-bundle.mjs check",
  "node scripts/pstack-bundle.mjs generate|verify <directory>",
  "node scripts/pstack-bundle.mjs install|rollback|uninstall [--project [path] | --global [path]] [--dry-run]",
  "node scripts/pstack-bundle.mjs status [--project [path] | --global [path]]",
].join("\n");

function git(cwd, args, encoding = "utf8") {
  return execFileSync("git", ["--no-replace-objects", "-C", cwd, ...args], {
    encoding, maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
}

function readJson(path) {
  if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) {
    throw new Error("Expected a regular JSON file at " + path);
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
}

function validatePin(pin) {
  if (pin.upstream !== upstream || !revisionId.test(pin.revision) || Object.keys(pin.components).length !== components.length) {
    throw new Error("Invalid P-stack source pin");
  }
  for (const name of components) {
    const component = pin.components[name];
    if (!revisionId.test(component?.tree) || !/^\d+\.\d+\.\d+$/.test(component?.version)) {
      throw new Error("Invalid source pin for " + name);
    }
  }
}

function sourcePin() {
  const pin = readJson(pinPath);
  validatePin(pin);
  const revision = pin.revision;
  try {
    if (git(source, ["rev-parse", "--verify", revision + "^{commit}"]).trim() !== revision) {
      throw new Error("Expected a commit");
    }
  } catch {
    throw new Error("Missing or invalid pinned revision " + revision + ". Fetch the fork history.");
  }
  if (git(source, ["status", "--porcelain", "--untracked-files=all", "--", ...components]).length) {
    throw new Error("P-stack source drift in the working tree");
  }
  for (const name of components) {
    const tree = pin.components[name].tree;
    if (git(source, ["rev-parse", revision + ":" + name]).trim() !== tree) {
      throw new Error("Pinned tree mismatch for " + name);
    }
    if (git(source, ["rev-parse", "HEAD:" + name]).trim() !== tree) {
      throw new Error("P-stack source drift in committed " + name + ". Review and update the pin.");
    }
    const manifest = JSON.parse(git(source, ["show", revision + ":" + manifests[name]]));
    if (manifest.version !== pin.components[name].version || manifest.license !== "MIT") {
      throw new Error("Pinned version or license mismatch for " + name);
    }
    if (git(source, ["cat-file", "-t", revision + ":" + name + "/LICENSE"]).trim() !== "blob") {
      throw new Error("Missing upstream license for " + name);
    }
  }
  return pin;
}

function checkArchive(root, pin) {
  const expected = git(source, ["ls-tree", "-r", "-z", pin.revision, "--", ...components])
    .split("\0").filter(Boolean);
  const files = new Map(components.flatMap((name) => fileList(root, name)));
  for (const entry of expected) {
    const tab = entry.indexOf("\t");
    const [mode, type, hash] = entry.slice(0, tab).split(" ");
    const path = entry.slice(tab + 1);
    const file = files.get(path);
    if (type !== "blob" || !file || !["100644", "100755"].includes(mode)) {
      throw new Error("Unsupported or missing pinned file " + path);
    }
    const blob = createHash("sha1").update("blob " + file.bytes.length + "\0").update(file.bytes).digest("hex");
    if (blob !== hash || file.executable !== (mode === "100755")) {
      throw new Error("Archive contents or mode drift at " + path);
    }
    files.delete(path);
  }
  if (files.size) throw new Error("Unexpected files in pinned archive");
}

function fileList(root, path) {
  const full = join(root, path);
  const stat = lstatSync(full);
  if (stat.isFile()) {
    return [[path, { bytes: readFileSync(full), executable: (stat.mode & 0o111) !== 0 }]];
  }
  if (stat.isDirectory()) {
    const entries = readdirSync(full).sort();
    if (entries.length) return entries.flatMap((name) => fileList(root, path + "/" + name));
  }
  throw new Error("Bundle drift at " + full + ": expected a file or nonempty directory");
}

function bundleDigest(root, pin) {
  const entries = readdirSync(root).filter((name) => name !== bundleFile).sort();
  const digest = createHash("sha256").update(JSON.stringify(pin) + "\n");
  for (const [path, file] of entries.flatMap((name) => fileList(root, name))) {
    digest.update(JSON.stringify([path, file.executable, file.bytes.length]) + "\n");
    digest.update(file.bytes);
  }
  return digest.digest("hex");
}

function generate(root, pin) {
  const archive = git(source, ["archive", "--format=tar", pin.revision, ...components], "buffer");
  execFileSync("tar", ["-xpf", "-", "-C", root], { input: archive, stdio: ["pipe", "pipe", "pipe"] });
  checkArchive(root, pin);
  const notice = [
    "# Upstream notices",
    "",
    "Source revision [" + pin.revision + "](" + pin.upstream + "/commit/" + pin.revision + ").",
    "",
    ...components.map((name) => "- " + name + " " + pin.components[name].version + " ([MIT license](" + name + "/LICENSE))."),
    "",
  ].join("\n");
  writeFileSync(join(root, "NOTICE.md"), notice, { flag: "wx" });
  writeJson(join(root, bundleFile), { ...pin, digest: bundleDigest(root, pin) });
  verifyBundle(root, pin.revision);
}

function verifyBundle(root, revision) {
  if (!lstatSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error("Unrecognized P-stack bundle at " + root);
  }
  const { digest, ...pin } = readJson(join(root, bundleFile));
  validatePin(pin);
  if ((revision && pin.revision !== revision) || digest !== bundleDigest(root, pin)) {
    throw new Error("Bundle drift at " + root);
  }
  return { ...pin, digest };
}

function withLock(root, dryRun, operation) {
  const lock = root + ".lock";
  if (lstatSync(lock, { throwIfNoEntry: false })) throw new Error("P-stack lock already exists at " + lock);
  if (dryRun) return operation();
  try {
    mkdirSync(lock, { mode: 0o700 });
  } catch (error) {
    if (error.code === "EEXIST") throw new Error("P-stack lock already exists at " + lock);
    throw error;
  }
  try {
    return operation();
  } finally {
    rmdirSync(lock);
  }
}

function stageNextTo(root, operation) {
  const tmp = mkdtempSync(join(dirname(root), rootName + "-stage-"));
  try {
    return operation(tmp);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function readInstallation(root) {
  const stat = lstatSync(root, { throwIfNoEntry: false });
  if (!stat) return null;
  if (!stat.isDirectory() || readdirSync(root).sort().join(",") !== "releases,state.json") {
    throw new Error("Existing path is unrecognized: " + root);
  }
  const releases = join(root, "releases");
  if (!lstatSync(releases).isDirectory()) throw new Error("Existing releases path is unrecognized: " + releases);
  const state = readJson(join(root, stateFile));
  const revisions = readdirSync(releases);
  if (Object.keys(state).sort().join(",") !== "active,previous" ||
      !revisionId.test(state.active) || (state.previous !== null && !revisionId.test(state.previous)) ||
      state.active === state.previous || !revisions.includes(state.active) ||
      (state.previous !== null && !revisions.includes(state.previous))) {
    throw new Error("Unrecognized P-stack installation state at " + root);
  }
  for (const revision of revisions) {
    if (!revisionId.test(revision)) throw new Error("Unrecognized release " + revision);
    verifyBundle(join(releases, revision), revision);
  }
  return state;
}

function replaceState(root, state) {
  stageNextTo(root, (dir) => {
    const path = join(dir, stateFile);
    writeJson(path, state);
    renameSync(path, join(root, stateFile));
  });
}

function install(root, state, pin) {
  const revision = pin.revision;
  if (!state) {
    stageNextTo(root, (dir) => {
      const releases = join(dir, "releases");
      const release = join(releases, revision);
      mkdirSync(release, { recursive: true });
      generate(release, pin);
      writeJson(join(dir, stateFile), { active: revision, previous: null });
      renameSync(dir, root);
    });
    return;
  }
  const release = join(root, "releases", revision);
  if (!lstatSync(release, { throwIfNoEntry: false })) {
    stageNextTo(root, (dir) => {
      generate(dir, pin);
      renameSync(dir, release);
    });
  }
  if (state.active !== revision) replaceState(root, { active: revision, previous: state.active });
}

function lifecycle(command, args) {
  const dryRun = args.includes("--dry-run");
  const scope = args.filter((arg) => arg !== "--dry-run");
  if (scope.length > 2 || (scope.length && !["--project", "--global"].includes(scope[0])) ||
      scope[1]?.startsWith("--") || (command === "status" && dryRun)) {
    throw new Error(usage);
  }
  const base = scope[0] === "--global"
    ? realpathSync(resolve(scope[1] ?? homedir()))
    : git(resolve(scope[1] ?? "."), ["rev-parse", "--show-toplevel"]).trim();
  if (!lstatSync(base).isDirectory()) throw new Error("Installation parent must be a directory");
  const root = join(base, rootName);
  const run = () => {
    const state = readInstallation(root);
    if (command === "status") {
      const directory = state ? join(root, "releases", state.active) : null;
      return { root, active: state?.active ?? null, previous: state?.previous ?? null, directory };
    }
    if (command === "install") {
      const pin = sourcePin();
      const installedManifest = join(root, "releases", pin.revision, bundleFile);
      if (state && lstatSync(installedManifest, { throwIfNoEntry: false })) {
        const installed = readJson(installedManifest);
        if (components.some((name) => installed.components[name].tree !== pin.components[name].tree ||
            installed.components[name].version !== pin.components[name].version)) {
          throw new Error("Installed release conflicts with source pin " + pin.revision);
        }
      }
      if (!dryRun) install(root, state, pin);
      return { root, action: "install", revision: pin.revision, dryRun };
    }
    if (command === "rollback") {
      if (!state?.previous) throw new Error("No previous P-stack release at " + root);
      if (!dryRun) replaceState(root, { active: state.previous, previous: state.active });
      return { root, action: "rollback", revision: state.previous, dryRun };
    }
    if (state && !dryRun) {
      stageNextTo(root, (dir) => renameSync(root, join(dir, "removed")));
    }
    return { root, action: "uninstall", dryRun };
  };
  return command === "status" ? run() : withLock(root, dryRun, run);
}

function main([command, ...args]) {
  if (command === "--help") return usage;
  if (command === "check" && args.length === 0) return sourcePin();
  if (command === "verify" && args.length === 1) return verifyBundle(resolve(args[0]));
  if (command === "generate" && args.length === 1) {
    const requested = resolve(args[0]);
    const path = join(realpathSync(dirname(requested)), basename(requested));
    const pin = sourcePin();
    return withLock(path, false, () => {
      if (lstatSync(path, { throwIfNoEntry: false })) throw new Error(path + " already exists");
      return stageNextTo(path, (dir) => {
        generate(dir, pin);
        renameSync(dir, path);
        return { directory: path, revision: pin.revision };
      });
    });
  }
  if (["install", "status", "rollback", "uninstall"].includes(command)) return lifecycle(command, args);
  throw new Error(usage);
}

try {
  const result = main(process.argv.slice(2));
  console.log(typeof result === "string" ? result : JSON.stringify(result));
} catch (error) {
  console.error("P-stack bundle: " + error.message);
  process.exitCode = 1;
}
