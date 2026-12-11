import Link from "next/link";
import { notFound } from "next/navigation";
import Photo from "@/app/photo";
import { db, STATUS, taka } from "@/lib/db";
import { requireAdmin } from "@/lib/guard";
import { saveDiscount, saveOrder } from "./actions";
import { CopyPhone, PrintInvoice } from "./tools";
export const dynamic = "force-dynamic";
export default async function OrderDetails({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) notFound();
  const o = await db.order.findUnique({ where: { id }, include: { items: { include: { product: { select: { slug: true } } } } } });
  if (!o) notFound();
  const date = o.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });
  const cancelled = o.status === "CANCELLED";
  const badges = <><em className={`status ${o.status}`}>{o.status}</em> <em className="status">{o.paymentStatus.replace("_", " ")}</em></>;
  return <main>
    <Link href="/admin/orders">← Back to Orders</Link>
    <div className="head"><div><h1 className="price">{o.orderNumber}</h1><small>{date}</small> {badges}</div><PrintInvoice order={{ ...o, date }} /></div>
    {(await searchParams).saved && <p role="status">Changes saved.</p>}
    <div className="od-grid">
      <div>
        <section className="card od-card"><h2>Ordered Products</h2>{o.items.map((i) => <div className="od-item" key={i.id}><Photo src={i.productImage} alt={i.productName} /><div><Link href={`/order/${i.product.slug}`}>{i.productName}</Link>{i.variantLabel && <> <em className="status">{i.variantLabel}</em></>}<br /><small>{taka(i.unitPrice)} × {i.quantity}</small></div><b className="price">{taka(i.lineTotal)}</b></div>)}</section>
        <section className="card od-card"><h2>Financial Summary</h2><dl><dt>Subtotal</dt><dd>{taka(o.subtotal)}</dd><dt>Delivery Charge</dt><dd>{taka(o.shippingFee)}</dd>{o.voucherCode && <><dt>Voucher Discount ({o.voucherCode})</dt><dd>-{taka(o.discountAmount - o.adminDiscount)}</dd></>}{o.adminDiscount > 0 && <><dt>Admin Discount{o.adminDiscountReason && ` (${o.adminDiscountReason})`}</dt><dd>-{taka(o.adminDiscount)}</dd></>}<dt><b>Grand Total</b></dt><dd><b>{taka(o.totalAmount)}</b></dd></dl></section>
      </div>
      <div>
        <form className="card od-card od-form" action={saveOrder} key={o.updatedAt.toISOString()}><h2>Fulfillment</h2><input type="hidden" name="id" value={o.id} />
          <label>Order Status<select name="status" defaultValue={o.status} disabled={cancelled}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label>Payment Status<select name="paymentStatus" defaultValue={o.paymentStatus} disabled={cancelled}>{["UNPAID", "PENDING_VERIFICATION", "PAID", "FAILED"].map((s) => <option key={s}>{s}</option>)}</select></label>
          <label>Courier Tracking ID<input name="tracking" defaultValue={o.courierTrackingId ?? ""} maxLength={120} disabled={cancelled} /></label>
          <label>Admin Note (internal)<textarea name="adminNote" defaultValue={o.adminNote ?? ""} maxLength={1000} rows={3} /></label>
          <button>Save Changes</button></form>
        {!cancelled && <form className="card od-card od-form" action={saveDiscount} key={`d-${o.adminDiscount}`}><h2>Admin Discount</h2><input type="hidden" name="id" value={o.id} />
          <label>Type<select name="kind"><option value="FIXED">Fixed amount ৳</option><option value="PERCENT">Percentage % of subtotal</option></select></label>
          <label>Value (0 removes it)<input name="value" type="number" min="0" step="1" required defaultValue={o.adminDiscount} /></label>
          <label>Reason (customer can see it)<input name="reason" maxLength={120} defaultValue={o.adminDiscountReason ?? ""} placeholder="Loyalty discount" /></label>
          <button>Apply discount</button></form>}
        <section className="card od-card"><h2>Customer &amp; Shipping</h2><p>{o.customerName}<br />{o.customerPhone} <CopyPhone phone={o.customerPhone} /></p><p><small>{o.deliveryZone === "INSIDE_DHAKA" ? "Inside Dhaka" : "Outside Dhaka"}</small><br />{o.shippingAddress}</p>{o.orderNote && <p><small>Order note</small><br />{o.orderNote}</p>}</section>
        <section className="card od-card"><h2>Payment</h2><p>{o.paymentMethod} <em className="status">{o.paymentStatus.replace("_", " ")}</em></p>{o.paymentMethod !== "COD" && o.transactionId && <p className="tag price">TrxID: {o.transactionId}</p>}</section>
      </div>
    </div>
  </main>;
}
