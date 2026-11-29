import path from "node:path";
import { defineConfig } from "vitest/config";

// Unit tests cover server actions and utilities only (no component tests).
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/lib/**/*.test.ts", "src/actions/**/*.test.ts"],
    exclude: ["node_modules", ".next", "src/generated"],
    restoreMocks: true,
    clearMocks: true,
  },
});
