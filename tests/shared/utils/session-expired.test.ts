import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSession,
  handleSessionExpired,
  setSessionExpiredHandler,
  setSessionUser,
} from "@/shared/utils/session";

describe("sesión caducada", () => {
  beforeEach(() => vi.stubEnv("BASE_URL", "/FractalFrontend/"));

  afterEach(() => {
    vi.unstubAllEnvs();
    clearSession("classroom");
    clearSession("admin");
    window.history.replaceState({}, "", "/");
  });

  it("redirige con la ruta del router, sin repetir el base de la app", () => {
    const redirect = vi.fn();
    setSessionExpiredHandler(redirect);
    setSessionUser("classroom", JSON.stringify({ id: 1 }), new Date(Date.now() + 3_600_000));
    window.history.replaceState({}, "", "/FractalFrontend/aula/cursos?tab=1");

    handleSessionExpired();

    expect(redirect).toHaveBeenCalledWith("/aula/cursos?tab=1");
  });

  it("quita el base aunque cambien las mayúsculas, sin alterar el resto de la ruta", async () => {
    await new Promise((resolve) => setTimeout(resolve));
    const redirect = vi.fn();
    setSessionExpiredHandler(redirect);
    setSessionUser("classroom", JSON.stringify({ id: 1 }), new Date(Date.now() + 3_600_000));
    window.history.replaceState({}, "", "/fractalfrontend/Aula/cursos?tab=A");

    handleSessionExpired();

    expect(redirect).toHaveBeenCalledWith("/Aula/cursos?tab=A");
  });
});
