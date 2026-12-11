import { requireAdmin } from "@/lib/guard";
import { db, STATUS, taka } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  await requireAdmin();

  const orders = await db.order.findMany({
    include: { items: true },
    orderBy: { id: "desc" },
  });
  const low = await db.product.findMany({
    where: { isActive: true, stock: { lte: 5 } },
  });
  const net = orders.filter((o) => o.status !== "CANCELLED");
  const revenue = net.reduce((a, o) => a + o.totalAmount, 0);
  const kpis = [
    ["Order value", taka(revenue)],
    ["Net orders", net.length],
    ["PENDING", orders.filter((o) => o.status === "PENDING").length],
    ["Average order", taka(net.length ? Math.round(revenue / net.length) : 0)],
    ["Low stock", low.length],
  ];
  return (
    <main>
      <h1>Dashboard</h1>
      <div className="grid">
        {kpis.map(([k, v]) => (
          <div className="card" key={k}>
            <small>{k}</small>
            <h2 className="price">{v}</h2>
          </div>
        ))}
      </div>
      <h2>Orders by status</h2>
      <div className="card">
        {STATUS.map((s) => {
          const n = orders.filter((o) => o.status === s).length;
          return (
            <label key={s}>
              {s}: {n}
              <meter
                style={{ width: "100%" }}
                max={orders.length || 1}
                value={n}
              />
            </label>
          );
        })}
      </div>
      <h2>Recent orders</h2>
      <div className="card">
        {orders.slice(0, 6).map((o) => (
          <p key={o.id}>
            <b>{o.orderNumber}</b>{" "}
            {o.items.map((i) => i.productName).join(", ") || "Order"},{" "}
            {taka(o.totalAmount)}, {o.status}
          </p>
        ))}
        {!orders.length && <p>No orders yet.</p>}
      </div>
      <h2>Low stock</h2>
      <div className="card">
        {low.map((p) => (
          <p key={p.id}>
            {p.name}: {p.stock} left
          </p>
        ))}
        {!low.length && <p>Stock levels are fine.</p>}
      </div>
    </main>
  );
}
