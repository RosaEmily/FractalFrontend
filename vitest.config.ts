import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath } from "node:url";

export default defineConfig({
  // Permite montar componentes .vue en los tests.
  plugins: [vue()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    globals: true,
    environment: "jsdom",
    include: ["tests/**/*.test.ts"], // busca tus tests
    passWithNoTests: true, // evita fallar si no hay tests
  },
});
