import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import Orders from "./orders";
export const dynamic = "force-dynamic";
export default async function Page() {
  await requireAdmin();
  const orders = await db.order.findMany({ include: { items: true }, orderBy: { id: "desc" } });
  return <Orders orders={orders.map((o) => ({ ...o, date: o.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) }))} />;
}
