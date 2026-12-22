/** Class của một khung hiển thị (2D/3D): khung ẩn thu về 0 bằng hiệu ứng thay vì bị gỡ khỏi trang. */
export const paneClass = (visible: boolean, ...extra: (string | false | undefined)[]) =>
  ['canvas-wrap', !visible && 'pane-hidden', ...extra].filter(Boolean).join(' ');

