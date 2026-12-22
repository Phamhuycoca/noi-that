import type { Row } from "../model";
export type ActionContext = {
  rows: Row[];
  r: Row;
  edit: (r: Row) => void;
  send: (rows: Row[]) => Promise<void>;
  info: (text: string) => void;
};
