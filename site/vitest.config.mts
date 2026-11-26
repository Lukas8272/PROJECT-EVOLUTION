import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const caminho = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Mesmo atalho do tsconfig.json: "@/..." aponta para src/.
      "@": caminho("./src"),
      // Nos testes, módulos de servidor podem ser importados direto.
      "server-only": caminho("./src/test/server-only.ts"),
    },
  },
});
