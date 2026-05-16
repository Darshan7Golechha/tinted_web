import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/domain/**", "src/application/**"],
      exclude: ["src/**/*.test.ts", "src/**/index.ts"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@/domain": path.resolve(__dirname, "./src/domain"),
      "@/infrastructure": path.resolve(__dirname, "./src/infrastructure"),
      "@/application": path.resolve(__dirname, "./src/application"),
      "@/presentation": path.resolve(__dirname, "./src/presentation"),
      "@/shared": path.resolve(__dirname, "./src/domain/shared"),
      "@/components": path.resolve(__dirname, "./src/presentation/components"),
    },
  },
});
