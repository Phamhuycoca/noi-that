import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  test: {
    testTimeout: 30000,
    include: [
      "src/features/engineering/planner/**/*.test.{ts,tsx}",
      "src/features/system/interface/**/*.test.{ts,tsx}",
      "src/features/public/**/*.test.tsx",
      "server/**/*.test.ts",
    ],
    setupFiles: ["src/features/engineering/planner/test/setup.ts"],
  },
});
