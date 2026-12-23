import type { KeyboardEvent } from "react";

// Enter and Space act like a click on elements that only look like buttons.
export const onActivate = (act: () => void) => (event: KeyboardEvent) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  act();
};
