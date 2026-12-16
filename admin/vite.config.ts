import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => {
  const isStandaloneBuild = process.env.npm_lifecycle_event === "build:hostinger";
  const colocatedAdmin = process.env.VITE_COLOCATED_ADMIN ?? (command === "build" && !isStandaloneBuild ? "true" : "false");
  return ({
  base: process.env.VITE_ADMIN_BASE ?? (command === "build" && colocatedAdmin === "true" ? "/admin/" : "/"),
  define: {
    "import.meta.env.VITE_COLOCATED_ADMIN": JSON.stringify(colocatedAdmin),
  },
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://localhost:4000", "/health": "http://localhost:4000" } },
  test: { environment: "jsdom", setupFiles: ["./src/test-setup.ts"] },
  });
});
