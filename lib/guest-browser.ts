import {createHash} from "node:crypto";
export const guestLifetime = 60 * 60 * 24 * 90;
export const guestCookie = (id:string) => "__Host-ks-guest-"+id;
export const guestDigest = (secret:string) =>
  createHash("sha256").update("guest-browser:"+secret).digest("hex");
