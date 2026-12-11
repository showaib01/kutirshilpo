"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Printer, Save } from "lucide-react";
import type { Order, OrderItem } from "@prisma/client";
import { setStatus } from "@/app/actions";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Invoice from "./invoice";

type Row = Order & { items: OrderItem[]; date: string };
const STATUS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const taka = (n: number) => "৳" + n.toLocaleString("en-IN");
const zone = (o: Row) => (o.deliveryZone === "INSIDE_DHAKA" ? "Inside Dhaka" : "Outside Dhaka");
const line = (i: OrderItem) => `${i.quantity} × ${i.productName}${i.variantLabel ? ` (${i.variantLabel})` : ""}`;
function SaveButton({ off }: { off: boolean }) {
  const { pending } = useFormStatus();
  return <button disabled={off || pending}><Save size={14} /> {pending ? "Saving…" : "Save"}</button>;
}

export default function Orders({ orders }: { orders: Row[] }) {
  const router = useRouter();
  const [tab, setTab] = useState("ALL");
  const [q, setQ] = useState("");
  const [pay, setPay] = useState("");
  const [toast, setToast] = useState("");
  const [invoice, setInvoice] = useState<Row | null>(null);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3000); return () => clearTimeout(t); }, [toast]);
  const term = q.trim().toLowerCase();
  const found = orders.filter((o) => (!pay || o.paymentMethod === pay) && [o.orderNumber, o.customerName, o.customerPhone].join(" ").toLowerCase().includes(term));
  const list = found.filter((o) => tab === "ALL" || o.status === tab);
  async function save(f: FormData) {
    try { await setStatus(f); setToast("Order saved."); }
    catch { setToast("Could not save. Check your connection and sign-in, then try again."); }
  }
  return (
    <main>
      <h1>Orders</h1>
      <div className="pills">{["ALL", ...STATUS].map((s) => <button type="button" key={s} className={`pill ${tab === s ? "on" : ""}`} onClick={() => setTab(s)}>{s[0] + s.slice(1).toLowerCase()} {found.filter((o) => s === "ALL" || o.status === s).length}</button>)}</div>
      <div className="filterbar">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order ID, name or mobile" aria-label="Search orders" />
        <select value={pay} onChange={(e) => setPay(e.target.value)} aria-label="Payment method"><option value="">All payments</option>{Array.from(new Set(orders.map((o) => o.paymentMethod))).map((m) => <option key={m}>{m}</option>)}</select>
      </div>
      {!list.length && <p>No orders match.</p>}
      {list.map((o) => (
        <article className="card order od-click" key={o.id} onClick={(e) => {
          if ((e.target as HTMLElement).closest("form, a, button, input, select") || window.getSelection()?.toString()) return;
          router.push(`/admin/orders/${o.id}`);
        }}>
          <div><Link className="price" href={`/admin/orders/${o.id}`}><b>{o.orderNumber}</b></Link><small>{o.date}</small><span>{o.customerName} · {o.customerPhone}</span><small>{zone(o)}: {o.shippingAddress}</small>{o.orderNote && <small>Note: {o.orderNote}</small>}</div>
          <div>{o.items.map((i) => <span key={i.id}>{line(i)}</span>)}<small>{o.paymentMethod}{o.transactionId && ` · TrxID ${o.transactionId}`}</small>{o.voucherCode && <span className="tag">{o.voucherCode} −{taka(o.discountAmount - o.adminDiscount)}</span>}{o.adminDiscount > 0 && <span className="tag">Admin −{taka(o.adminDiscount)}</span>}<b className="price">{taka(o.totalAmount)}</b></div>
          <form action={save} key={`${o.status}-${o.paymentStatus}-${o.courierTrackingId}`}>
            <input type="hidden" name="id" value={o.id} />
            <select name="status" defaultValue={o.status} aria-label="Order status">{STATUS.map((s) => <option key={s}>{s}</option>)}</select>
            <select name="paymentStatus" defaultValue={o.paymentStatus} aria-label="Payment status">{["UNPAID", "PENDING_VERIFICATION", "PAID", "FAILED"].map((s) => <option key={s}>{s}</option>)}</select>
            <input name="tracking" defaultValue={o.courierTrackingId ?? ""} placeholder="Courier tracking ID" maxLength={120} />
            <SaveButton off={o.status === "CANCELLED"} />
            <button type="button" onClick={() => setInvoice(o)}><Printer size={14} /> Invoice</button>
          </form>
        </article>
      ))}
      {toast && <div className="toast" role="status">{toast}</div>}
      {invoice && <Invoice invoice={invoice} onClose={() => setInvoice(null)} />}
    </main>
  );
}
