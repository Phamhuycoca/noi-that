import { useCallback, useEffect, useState } from "react";
import { post } from "./api";
import type { DesignerConfig } from "./model";

export type PublishedPage = {
  id: string;
  itemId: string;
  title: string;
  config: DesignerConfig;
  updatedAt: string;
  owner: string;
  // Admin also sees pages of other accounts.
  mine: boolean;
};
export function usePages() {
  const [pages, setPages] = useState<PublishedPage[]>();
  const [failed, setFailed] = useState(false);
  const reload = useCallback(async () => {
    try {
      const result = await post<{ pages: PublishedPage[] }>("pages/list", {});
      setPages(result.pages);
      setFailed(false);
      return result.pages;
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the server
    void reload();
  }, [reload]);
  return { pages, failed, reload };
}
export const pageLink = (id: string) => `${window.location.origin}/p/${id}`;
export const opensOnlyHere = () =>
  ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
