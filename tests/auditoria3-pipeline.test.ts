// F-15: `npm ci` exige lockfile versionado y la CI debe correr sobre `dev-v2`.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("F-15: pipeline", () => {
  const workflow = read(".github/workflows/main.yml");

  it("no ignora el lockfile que `npm ci` necesita", () => {
    expect(workflow).toContain("npm ci");
    expect(read(".gitignore")).not.toMatch(/^package-lock\.json$/m);
  });

  it("corre en los PR contra dev-v2", () => {
    expect(workflow.split("pull_request:")[1]!.split("permissions:")[0]).toContain("dev-v2");
  });
});
