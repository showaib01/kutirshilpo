import "server-only";
import { z } from "zod";
import { prisma } from "./prisma";
const blank = (v: unknown) => (v === "" || v == null ? undefined : v);
export const filterSchema = z.object({
  months: z.coerce.number().int().min(0).max(120).default(0), // 0 = all time
  minSpent: z.coerce.number().min(0).default(0),
  maxSpent: z.preprocess(blank, z.coerce.number().min(0).optional()),
  minOrders: z.coerce.number().int().min(1).default(1),
  validEmailOnly: z.boolean().default(true),
  sort: z.enum(["SPENT", "ORDERS", "RECENT", "OLDEST"]).default("SPENT"),
});
export type Recipient = { id: string; name: string; email: string | null; phone: string; totalOrders: number; totalSpent: number; lastOrderAt: string };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function segment(raw: unknown): Promise<Recipient[]> {
  const f = filterSchema.parse(raw);
  const since = f.months ? new Date(new Date().setMonth(new Date().getMonth() - f.months)) : undefined;
  const groups = await prisma.order.groupBy({
    by: ["userId"],
    where: { status: { not: "CANCELLED" }, ...(since ? { createdAt: { gte: since } } : {}) },
    _count: { _all: true }, _sum: { totalAmount: true }, _max: { createdAt: true },
    having: { totalAmount: { _sum: { gte: f.minSpent, ...(f.maxSpent !== undefined ? { lte: f.maxSpent } : {}) } }, userId: { _count: { gte: f.minOrders } } },
  });
  const users = await prisma.user.findMany({ where: { id: { in: groups.map((g) => g.userId) }, role: "USER", ...(f.validEmailOnly ? { email: { not: null } } : {}) }, select: { id: true, name: true, email: true, phone: true } });
  const by = new Map(groups.map((g) => [g.userId, g]));
  const rows = users.filter((u) => !f.validEmailOnly || (u.email && EMAIL.test(u.email))).map((u) => {
    const g = by.get(u.id)!;
    return { ...u, totalOrders: g._count._all, totalSpent: g._sum.totalAmount ?? 0, lastOrderAt: (g._max.createdAt ?? new Date(0)).toISOString() };
  });
  const sorter = { SPENT: (a: Recipient, b: Recipient) => b.totalSpent - a.totalSpent, ORDERS: (a: Recipient, b: Recipient) => b.totalOrders - a.totalOrders, RECENT: (a: Recipient, b: Recipient) => b.lastOrderAt.localeCompare(a.lastOrderAt), OLDEST: (a: Recipient, b: Recipient) => a.lastOrderAt.localeCompare(b.lastOrderAt) }[f.sort];
  return rows.sort(sorter).slice(0, 1000);
}
