import { createRequire } from "node:module";

// Designable loads its styles with require(); Node has no use for them.
createRequire(import.meta.url).extensions[".scss"] = () => {};
if (typeof document !== "undefined") {
  // It recognises a window by this tag, which the test globals lack.
  Object.defineProperty(globalThis, Symbol.toStringTag, {
    value: "Window",
    configurable: true,
  });
  // jsdom has no layout, so nothing is ever under a point.
  document.elementFromPoint ??= () => null;
}
