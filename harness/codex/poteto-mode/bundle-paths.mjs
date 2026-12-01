import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../../scripts/pstack-bundle.mjs", import.meta.url));

export function bundlePaths(project) {
  let status;
  try {
    status = execFileSync(process.execPath, [script, "status", "--project", project], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    throw new Error(error.stderr?.trim() || error.message);
  }

  const { active, directory } = JSON.parse(status);
  if (!directory) {
    throw new Error("No active project P-stack bundle. Run pstack-bundle.mjs install --project first.");
  }
  const pstack = join(directory, "pstack");
  return {
    revision: active,
    pstack,
    router: join(pstack, "skills/poteto-mode/SKILL.md"),
    teamKit: join(directory, "cursor-team-kit"),
  };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(bundlePaths(process.argv[2] ?? ".")));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
