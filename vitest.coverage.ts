import { defineConfig } from "vitest/config"
import browser from "./vitest.browser.js"

export default defineConfig({
  test: {
    projects: [{ test: { name: "node" } }, browser],
    coverage: {
      include: ["src/**/*.ts"],
      reporter: ["text", "lcov"],
    },
  },
})
