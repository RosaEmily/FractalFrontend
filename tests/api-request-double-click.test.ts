import axios from "axios";
import { describe, expect, it } from "vitest";
import { ApiRequest } from "@/shared/helpers/axios/base";

/** Cliente con un adaptador que cuenta las llamadas reales y tarda en responder. */
const client = () => {
  const calls: string[] = [];
  const instance = axios.create({
    adapter: async (config) => {
      calls.push(`${config.method}:${config.url}`);
      await new Promise((resolve) => setTimeout(resolve, 20));
      return {
        data: { success: true, data: { n: calls.length } },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    },
  });
  return { api: new ApiRequest(instance), calls };
};

describe("doble clic en escrituras", () => {
  it("dos POST idénticos a la vez hacen una sola llamada y comparten el resultado", async () => {
    const { api, calls } = client();

    const [a, b] = await Promise.all([
      api.post("/x", { name: "A" }),
      api.post("/x", { name: "A" }),
    ]);

    expect(calls).toHaveLength(1);
    expect(a).toEqual(b);
  });

  it("cuerpos distintos o rutas distintas sí se envían", async () => {
    const { api, calls } = client();

    await Promise.all([
      api.post("/x", { name: "A" }),
      api.post("/x", { name: "B" }),
      api.post("/y", { name: "A" }),
      api.delete("/x/1"),
      api.delete("/x/2"),
    ]);

    expect(calls).toHaveLength(5);
  });

  it("terminada la primera, repetir la misma escritura vuelve a enviarla", async () => {
    const { api, calls } = client();

    await api.put("/x/1", { a: 1 });
    await api.put("/x/1", { a: 1 });

    expect(calls).toHaveLength(2);
  });
});
