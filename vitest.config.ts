import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    // Most users are here, and it is ahead of UTC, which is where the date bugs were.
    env: { TZ: "Africa/Lagos" },
    restoreMocks: true,
  },
});
