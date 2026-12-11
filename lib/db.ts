export { prisma as db } from "./prisma";
export const STATUS = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
export const taka = (n: number) => "৳" + n.toLocaleString("en-IN");
