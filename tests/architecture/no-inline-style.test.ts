import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..", "..", "src");

function vueFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return vueFiles(path);
    return entry.name.endsWith(".vue") ? [path] : [];
  });
}

describe("convención de estilos", () => {
  it("ningún .vue lleva CSS dentro: va en un .css con <style src>", () => {
    const inline = vueFiles(SRC)
      .filter((file) => /^<style(?![^>]*\bsrc=)[^>]*>/m.test(readFileSync(file, "utf8")))
      .map((file) => relative(SRC, file));

    expect(inline).toEqual([]);
  });
});
