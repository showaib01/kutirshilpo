import type { Order, OrderItem } from "@prisma/client";
import { ChevronDown } from "lucide-react";
import CustomerInvoice from "./customer-invoice";
import Photo from "@/app/photo";
import { STATUS, taka } from "@/lib/db";
export default function OrderCard({ o }: { o: Order & { items: OrderItem[] } }) {
  const step = STATUS.indexOf(o.status);
  const count = o.items.reduce((a, i) => a + i.quantity, 0);
  return <details className="card order-card">
    <summary>
      <span><b className="price">{o.orderNumber}</b><small>{o.createdAt.toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric" })}</small><small>{count} {count === 1 ? "item" : "items"} • {o.items[0]?.productName}{o.items.length > 1 && ` +${o.items.length - 1} more`}</small></span>
      <span><em className={`status ${o.status}`}>{o.status}</em><em className="status">{o.paymentStatus.replace("_", " ")}</em></span>
      <span className="total"><b className="price">{taka(o.totalAmount)}</b><small>View details <ChevronDown size={16} /></small></span>
    </summary>
    <div className="detail">
      {o.status === "CANCELLED" ? <p role="status">This order was cancelled.</p> : <ol className="steps">{["Order Placed", "Confirmed", "Processing", "Shipped", "Delivered"].map((l, i) => <li key={l} className={i <= step ? "done" : ""} aria-current={i === step ? "step" : undefined}>{l}</li>)}</ol>}
      {o.courierTrackingId && <p className="tag">Courier tracking: {o.courierTrackingId}</p>}
      {o.items.map((i) => <div className="line" key={i.id}><Photo src={i.productImage} alt={i.productName} /><span>{i.productName} {i.variantLabel && <em className="status">{i.variantLabel}</em>}<small>{i.quantity} × {taka(i.unitPrice)}</small></span><b className="price">{taka(i.lineTotal)}</b></div>)}
      <div className="two">
        <dl><dt>Subtotal</dt><dd>{taka(o.subtotal)}</dd><dt>Delivery fee</dt><dd>{taka(o.shippingFee)}</dd>{o.voucherCode && <><dt>Voucher {o.voucherCode}</dt><dd>-{taka(o.discountAmount - o.adminDiscount)}</dd></>}{o.adminDiscount > 0 && <><dt>{o.adminDiscountReason || "Discount"}</dt><dd>-{taka(o.adminDiscount)}</dd></>}<dt><b>Grand total</b></dt><dd><b>{taka(o.totalAmount)}</b></dd></dl>
        <dl><dt>Address</dt><dd>{o.shippingAddress}</dd><dt>Zone</dt><dd>{o.deliveryZone === "INSIDE_DHAKA" ? "Inside Dhaka" : "Outside Dhaka"}</dd><dt>Payment</dt><dd>{o.paymentMethod}</dd></dl>
      </div>
      <CustomerInvoice order={{ ...o, adminNote: null, date: o.createdAt.toISOString() }} />
    </div>
  </details>;
}
