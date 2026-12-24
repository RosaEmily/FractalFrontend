// Filtros de columna del listado: cambiar el modo y elegir en un selector
// no pueden romper ni cerrar el menú antes de "Aplicar".
import { afterEach, describe, expect, it, vi } from "vitest";
import { createPinia } from "pinia";
import PrimeVue from "primevue/config";
import ToastService from "primevue/toastservice";
import { FilterMatchMode } from "@primevue/core";
import { CONFIG } from "@/shared/constants/primevue";
import { flush, mount } from "./auditoria3-helpers";

vi.mock("vue-router", () => ({ useRoute: () => ({ name: "listado" }), useRouter: () => ({ push: vi.fn() }) }));

window.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });

const columns = [
  { field: "name", header: "Nombre", showFilterMenu: true, filter: { value: null, matchMode: FilterMatchMode.CONTAINS } },
  {
    field: "status",
    header: "Estado",
    showFilterMenu: true,
    showFilterMatchModes: false,
    filter: { value: null, matchMode: FilterMatchMode.EQUALS },
    filterConfig: {
      component: "select",
      selectProps: { optionLabel: "label", optionValue: "value", options: [{ label: "Pagado", value: "paid" }] },
    },
  },
];

let view: ReturnType<typeof mount> | undefined;
afterEach(() => {
  view?.unmount();
  document.body.innerHTML = "";
  sessionStorage.clear();
});

const render = async () => {
  const reload = vi.fn().mockResolvedValue({ items: [], meta: { total: 0 } });
  const { default: Grid } = await import("@/shared/components/ui/grid/index.vue");
  view = mount(Grid, { columns, reload, lazy: true }, (app) => {
    app.use(createPinia());
    app.use(PrimeVue, CONFIG);
    app.use(ToastService);
  });
  await flush();
  return reload;
};

const click = async (element: Element | null | undefined) => {
  expect(element).toBeTruthy();
  for (const type of ["mousedown", "mouseup", "click"]) {
    element!.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
  }
  await flush();
};

const overlay = () => document.querySelector(".p-datatable-filter-overlay");
const openFilter = (index: number) =>
  click(document.querySelectorAll(".p-datatable-column-filter-button")[index]);
const choose = async (label: string) => {
  await click(overlay()?.querySelector('[role="combobox"]'));
  await click([...document.querySelectorAll('[role="option"]')].find((o) => o.textContent?.trim() === label));
};
const apply = () =>
  click([...overlay()!.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Aplicar"));

describe("filtros de columna", () => {
  it.each([
    ["Empieza con", "startsWith"],
    ["Igual a", "equals"],
  ])("cambiar el modo a '%s' mantiene el menú y se envía", async (label, matchMode) => {
    const reload = await render();
    await openFilter(0);
    await choose(label);
    expect(overlay(), "el menú sigue abierto").not.toBeNull();

    const input = overlay()!.querySelector("input[type=text]") as HTMLInputElement;
    input.value = "Ana";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await apply();

    expect(reload).toHaveBeenLastCalledWith(
      expect.objectContaining({ filters: { name: { value: "Ana", matchMode } } }),
    );
    // Lo escrito no queda en el navegador, sea cual sea el modo.
    expect(sessionStorage.getItem("dt-fractal:listado")).not.toContain("Ana");
  });

  it("elegir en un selector de una opción no cierra el menú y se aplica", async () => {
    const reload = await render();
    await openFilter(1);
    await choose("Pagado");
    expect(overlay(), "el menú sigue abierto").not.toBeNull();
    await apply();

    expect(reload).toHaveBeenLastCalledWith(
      expect.objectContaining({ filters: { status: { value: "paid", matchMode: "equals" } } }),
    );
  });
});
