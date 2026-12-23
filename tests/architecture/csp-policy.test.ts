// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HtmlTagDescriptor, Plugin, UserConfig, UserConfigFnObject } from "vite";
import viteConfig from "../../vite.config";

const load = (): UserConfig =>
  (viteConfig as UserConfigFnObject)({ command: "serve", mode: "test" });

describe("CSP del build", () => {
  it("permite la vista previa de PDF en un iframe propio o blob:", () => {
    const plugin = (load().plugins as Plugin[]).find(
      (p) => p.name === "fractal-security-policy",
    )!;
    const [tag] = (
      plugin.transformIndexHtml as () => HtmlTagDescriptor[]
    )();

    const directives = String(tag.attrs?.content).split("; ");
    expect(directives).toContain("frame-src 'self' blob:");
    expect(directives).toContain("object-src 'none'");
  });
});

describe("Servidor de desarrollo", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("toma los hosts permitidos de DEV_ALLOWED_HOSTS", () => {
    vi.stubEnv("DEV_ALLOWED_HOSTS", "app.test, otro.test");

    const server = load().server!;
    expect(server.allowedHosts).toEqual(["app.test", "otro.test"]);
    expect((server.cors as { origin: string[] }).origin).toContain("https://app.test");
    expect((server.cors as { origin: string[] }).origin).not.toContain("https://local.fractal.com");
  });
});
