// Width of one grid column plus its gap, used to turn a drag into whole columns.
export function columnPixels(
  grid: HTMLElement | null | undefined,
  columns: number,
) {
  const style = grid ? getComputedStyle(grid) : undefined;
  const gap = Number.parseFloat(style?.columnGap ?? "12") || 12;
  const padding =
    (Number.parseFloat(style?.paddingLeft ?? "0") || 0) +
    (Number.parseFloat(style?.paddingRight ?? "0") || 0);
  return ((grid?.clientWidth ?? 600) - padding + gap) / columns;
}
