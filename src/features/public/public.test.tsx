// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import PublicPage from "./index";
import { emptyConfig, makeContent, makeField } from "../system/interface/model";

const id = "0123456789abcdef0123456789abcdef";
const config = {
  ...emptyConfig,
  title: "Tủ bếp An Cường",
  fields: [makeContent("Heading"), makeField("Input")],
};
function answer(...responses: (object | Error)[]) {
  const fetch = vi.fn(async (url: string) => {
    void url;
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
const ok = (data: unknown) => ({
  ok: true,
  status: 200,
  json: async () => data,
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.title = "";
  document.querySelector('meta[name="robots"]')?.remove();
});

it("shows a published page without any internal request", async () => {
  const fetch = answer(ok({ title: config.title, config }));
  render(<PublicPage id={id} />);
  await screen.findByRole("main", { name: config.title });
  await waitFor(() => expect(document.title).toBe(config.title));
  expect(
    document.querySelector('meta[name="robots"]')?.getAttribute("content"),
  ).toBe("noindex");
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    `/api/public/page/${id}`,
  ]);
  expect(screen.queryByText("Kiểm tra biểu mẫu")).toBeNull();
});

it("uses the designed width, or 1100px when none was set", async () => {
  answer(ok({ title: config.title, config }));
  render(<PublicPage id={id} />);
  expect((await screen.findByRole("main")).style.maxWidth).toBe("1100px");
  cleanup();
  const sized = { ...config, canvasSize: { width: 640, height: 400 } };
  answer(ok({ title: config.title, config: sized }));
  render(<PublicPage id={id} />);
  expect((await screen.findByRole("main")).style.maxWidth).toBe("640px");
});

it("explains a page that is gone or a broken link", async () => {
  const gone = "Trang này không tồn tại hoặc đã ngừng đăng.";
  answer({ ok: false, status: 404, json: async () => ({}) });
  render(<PublicPage id={id} />);
  await screen.findByText(gone);
  cleanup();
  const fetch = answer();
  render(<PublicPage id="abc" />);
  await screen.findByText(gone);
  expect(fetch).not.toHaveBeenCalled();
});

it("retries after a network failure", async () => {
  answer(new Error("offline"), ok({ title: config.title, config }));
  render(<PublicPage id={id} />);
  fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
  await screen.findByRole("main", { name: config.title });
});
