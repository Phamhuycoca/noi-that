import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { designableAlias } from "./designable.alias.ts";
export default defineConfig({
  plugins: [react()],
  resolve: { alias: designableAlias },
  test: {
    testTimeout: 30000,
    include: [
      "src/features/engineering/planner/**/*.test.{ts,tsx}",
      "src/features/system/interface/**/*.test.{ts,tsx}",
      "src/features/public/**/*.test.tsx",
      "server/**/*.test.ts",
    ],
    setupFiles: [
      "src/features/engineering/planner/test/setup.ts",
      "src/features/system/interface/designable/test-setup.ts",
    ],
  },
});
