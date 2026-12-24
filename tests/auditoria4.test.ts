import { describe, expect, it, vi } from "vitest";
import axios from "axios";
import { createPinia } from "pinia";
import { createMemoryHistory, createRouter } from "vue-router";
import { fakeNetwork, flush, mount } from "./auditoria3-helpers";

describe("ids interpolados en la URL", () => {
  it("no permiten salir del recurso", async () => {
    const calls = fakeNetwork(() => ({ data: null }));
    const { default: students } = await import("@/modules/classroom/repositories/student.repository");
    const { default: testimonials } = await import(
      "@/modules/admin/modules/certification/modules/testimonials/repositories/testimonial.repository"
    );

    await students.course("1/../../auth?x=1");
    await testimonials.edit("../users");

    expect(calls.map((c) => c.url)).toEqual([
      expect.stringMatching(/\/courses\/1%2F\.\.%2F\.\.%2Fauth%3Fx%3D1$/),
      "testimonials/..%2Fusers",
    ]);
  });
});

describe("destacar testimonios", () => {
  it("envía la huella de cada texto y propaga el 409 con su mensaje", async () => {
    let body: unknown;
    axios.defaults.adapter = async (config) => {
      body = JSON.parse(String(config.data));
      const response = { data: {}, status: 200, statusText: "OK", headers: {}, config };
      return response;
    };
    vi.resetModules();
    const { default: testimonials } = await import(
      "@/modules/admin/modules/certification/modules/testimonials/services/testimonial.service"
    );

    await testimonials.featured([{ id: 7, bodyHash: "abc" }], true);

    expect(body).toEqual({ ids: [7], is_featured: 1, body_hashes: { "7": "abc" } });

    vi.resetModules();
    fakeNetwork(() => ({ status: 409 }));
    const { default: fresh } = await import(
      "@/modules/admin/modules/certification/modules/testimonials/services/testimonial.service"
    );
    await expect(fresh.featured([{ id: 7, bodyHash: "abc" }], true)).rejects.toMatchObject({ httpCode: 409 });
  });
});

describe("soporte del aula", () => {
  it("usa el WhatsApp configurado, nunca el de relleno", async () => {
    vi.resetModules();
    fakeNetwork((call) => ({
      data: call.url === "landing/general" ? { whatsapp: "+51 987 654 321", banner: [], kpis: [], partners: [] } : null,
    }));
    const { default: Sidebar } = await import("@/modules/classroom/components/layout/classroom-sidebar.vue");
    const router = createRouter({
      history: createMemoryHistory(),
      routes: ["home", "contact"].map((name) => ({ path: `/${name}`, name, component: { render: () => null } })),
    });
    const view = mount(Sidebar, { menu: [], badges: {} }, (app) => {
      app.use(createPinia());
      app.use(router);
    });
    await flush();

    const links = [...view.root.querySelectorAll("a[target=_blank]")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(["https://wa.me/51987654321"]);
    view.unmount();
  });
});

describe("filas omitidas al guardar clases", () => {
  it("distingue la repetida del formulario de la que ya existe", async () => {
    const { describeSkipped } = await import(
      "@/modules/admin/modules/enrollments/modules/class-sessions/utils/class-session-bulk"
    );
    const row = (reason: "duplicated_in_payload" | "already_exists") => ({ schedule_id: 1, session_date: "2027-01-04", reason });

    expect(describeSkipped([row("already_exists")])).toBe("1 ya existe, no tienes permiso para actualizarla.");
    expect(describeSkipped([row("duplicated_in_payload"), row("already_exists"), row("already_exists")])).toBe(
      "1 repetida(s) en el formulario (mismo horario y fecha). 2 ya existen, no tienes permiso para actualizarlas.",
    );
  });
});
