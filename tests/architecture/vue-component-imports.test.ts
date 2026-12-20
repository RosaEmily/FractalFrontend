import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Un componente usado en el template sin importarlo no rompe vue-tsc ni el build:
 * Vue solo avisa en consola ("Failed to resolve component") y renderiza una
 * etiqueta vacía. Pasa con facilidad al mover markup a subcomponentes.
 */

const SRC = join(__dirname, "..", "..", "src");
const BUILTIN = new Set(["Transition", "TransitionGroup", "KeepAlive", "Teleport", "Suspense", "RouterLink", "RouterView", "Component"]);


function vueFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? vueFiles(full) : full.endsWith(".vue") ? [full] : [];
  });
}

function unresolved(source: string, selfName: string): string[] {
  const template = source.match(/<template[^>]*>([\s\S]*)<\/template>/)?.[1] ?? "";
  const markup = template.replace(/<!--[\s\S]*?-->/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  const script = [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");

  const tags = new Set<string>([...markup.matchAll(/<([A-Z][A-Za-z0-9]+)/g)].map((m) => m[1]));
  for (const m of markup.matchAll(/<([a-z]+(?:-[a-z0-9]+)+)/g)) {
    tags.add(m[1].split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join(""));
  }

  return [...tags].filter((tag) => tag !== selfName && !BUILTIN.has(tag) && !new RegExp(`\\b${tag}\\b`).test(script)).sort();
}

describe("componentes del template", () => {
  it("todo componente usado en un template está importado", () => {
    const problems: string[] = [];
    for (const file of vueFiles(SRC)) {
      const rel = relative(join(SRC, ".."), file).replaceAll("\\", "/");
      const base = (file.split("/").pop() ?? "").replace(".vue", "");
      const selfName = base.split("-").map((p) => p[0]?.toUpperCase() + p.slice(1)).join("");
      for (const tag of unresolved(readFileSync(file, "utf8"), selfName)) {
        problems.push(`${rel}: <${tag}> sin importar`);
      }
    }
    expect(problems).toEqual([]);
  });
});
