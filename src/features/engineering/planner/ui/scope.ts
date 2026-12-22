export let prefix = "";
export let draftPrefix = "";
export function setScope(account: string, drawing: string | null) {
  prefix = "orbit:" + encodeURIComponent(account) + ":";
  draftPrefix = prefix + encodeURIComponent(drawing || "draft") + ":";
}
