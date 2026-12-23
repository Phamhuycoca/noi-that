import { fileURLToPath } from "node:url";

// These packages point bundlers to an "esm" folder they were published without.
export const designableAlias = ["core", "react", "shared"].map((name) => ({
  find: new RegExp(`^@designable-next/${name}$`),
  replacement: fileURLToPath(
    new URL(
      `node_modules/@designable-next/${name}/lib/index.js`,
      import.meta.url,
    ),
  ).replaceAll("\\", "/"),
}));
