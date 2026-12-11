import { randomBytes } from "node:crypto";
export const userCode = () =>
  "KS-U" + randomBytes(5).toString("hex").toUpperCase();
