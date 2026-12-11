"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import type { Order, OrderItem } from "@prisma/client";
import BrandLogo from "@/components/BrandLogo";
import { Emblem } from "@/components/Logo";
import { getInvoiceStore } from "./invoice-store";
const taka = (n: number) => "৳" + n.toLocaleString("en-IN");
const PAY = { COD: "Cash on Delivery", BKASH: "bKash", NAGAD: "Nagad" } as const;
const PAY_SHORT = { COD: "COD", BKASH: "bKash", NAGAD: "Nagad" } as const;
const STAR = "M0 -3.4L0.9 -0.9L3.4 0L0.9 0.9L0 3.4L-0.9 0.9L-3.4 0L-0.9 -0.9Z";
/** Circular artisan hallmark stamp. Self-contained SVG; Bangla sits on a straight baseline (never on a curve). */
function ArtisanStamp() {
  const petals = [0, 1, 2, 3, 4, 5], G = "#1B4332", R = "#B91C1C";
  return (
    <svg viewBox="0 0 150 150" width="104" height="104" style={{ width: "104px", height: "104px", flexShrink: 0 }} role="img" aria-label="Authentic handcrafted — verified craft">
      <defs><path id="inv-stamp-arc" d="M28 92.1A50 50 0 1 1 122 92.1" /></defs>
      <circle cx="75" cy="75" r="70" fill="none" stroke={G} strokeWidth="1.4" />
      <circle cx="75" cy="75" r="65" fill="none" stroke={R} strokeWidth="3.2" />
      <circle cx="75" cy="75" r="60.5" fill="none" stroke={R} strokeWidth="1.1" strokeDasharray="1.8 3.2" strokeLinecap="round" />
      <text fontFamily="Georgia, 'Times New Roman', serif" fontSize="7.2" fontWeight="700" letterSpacing="2.1" fill={G}>
        <textPath href="#inv-stamp-arc" startOffset="50%" textAnchor="middle">AUTHENTIC HANDCRAFTED</textPath>
      </text>
      <path d={STAR} fill={G} transform="translate(24.1 83.7) rotate(-10)" />
      <path d={STAR} fill={G} transform="translate(125.9 83.7) rotate(10)" />
      <g transform="translate(59 42) scale(0.5)">
        <g fill="none" stroke={G} strokeWidth="3" strokeLinecap="round">{petals.map((i) => <ellipse key={i} cx="32" cy="18" rx="7" ry="13" transform={`rotate(${i * 60} 32 32)`} />)}</g>
        <circle cx="32" cy="32" r="4.2" fill="#C86D51" />
        <g fill="#C86D51">{petals.map((i) => <circle key={i} cx="32" cy="4.5" r="2" transform={`rotate(${30 + i * 60} 32 32)`} />)}</g>
      </g>
      <text x="75" y="94" textAnchor="middle" fontFamily="'Tiro Bangla','Hind Siliguri',serif" fontSize="14.5" fontWeight="600" fill={G}>কুটিরশিল্প</text>
      <line x1="34" y1="103" x2="116" y2="103" stroke={R} strokeWidth="0.7" />
      <line x1="34" y1="116" x2="116" y2="116" stroke={R} strokeWidth="0.7" />
      <text x="75" y="111.5" textAnchor="middle" dominantBaseline="middle" fontFamily="Georgia, 'Palatino Linotype', serif" fontSize="6.6" fontWeight="700" letterSpacing="2.2" fill={R}>VERIFIED CRAFT</text>
    </svg>
  );
}
export default function Invoice({ invoice: o, onClose }: { invoice: Order & { items: OrderItem[]; date: string }; onClose: () => void }) {
  const [store, setStore] = useState({ phone: "", email: "", address: "" });
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => { setHost(document.body); getInvoiceStore().then(setStore).catch(() => {}); }, []);
  if (!host) return null;
  const d = new Date(o.createdAt);
  const issued = isNaN(+d) ? o.date : d.toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).replace(/\bam\b/, "AM").replace(/\bpm\b/, "PM");
  const voucher = Math.max(0, o.discountAmount - o.adminDiscount), admin = Math.max(0, o.adminDiscount);
  const contact = [store.phone, store.email].filter(Boolean).join(" · ");
  const rows: [string, string, boolean?][] = [["Subtotal", taka(o.subtotal)], ["Delivery Charge", o.shippingFee > 0 ? taka(o.shippingFee) : "FREE (৳0)"]];
  if (voucher > 0) rows.push([`Voucher Discount${o.voucherCode ? ` (${o.voucherCode})` : ""}`, `- ${taka(voucher)}`]);
  if (admin > 0) rows.push([`Admin Discount${o.adminDiscountReason ? ` (${o.adminDiscountReason})` : ""}`, `- ${taka(admin)}`]);
  return createPortal(
    <div className="modal inv-root">
      <div className="inv-wrap">
        <div className="inv-actions noprint"><button type="button" onClick={() => window.print()}><Printer size={14} /> Print</button> <button type="button" className="icon" onClick={onClose}><X size={14} /> Close</button></div>
        <article className="inv">
          <div className="inv-wm" aria-hidden="true"><Emblem variant="full" size={320} /></div>
          <div className="inv-bar" />
          <header className="inv-head">
            <div>
              <div className="inv-logo"><BrandLogo theme="color" height={60} /></div>
              <div className="inv-tag">Authentic Bangladeshi Handicrafts</div>
              <div className="inv-small">{contact}{contact && store.address ? <br /> : null}{store.address}</div>
            </div>
            <div className="inv-meta">
              <div className="inv-title">INVOICE</div>
              <div className="inv-id">#{o.orderNumber.replace(/^#/, "")}</div>
              <div className="inv-small">{issued}</div>
              <div className="inv-pills"><span className="inv-pill">Payment: {PAY_SHORT[o.paymentMethod]} • {o.paymentStatus.replace(/_/g, " ")}</span><span className="inv-pill dark">Order: {o.status}</span></div>
            </div>
          </header>
          <section className="inv-info">
            <div><h4>Billed &amp; Shipped To</h4><b>{o.customerName}</b><div className="inv-mono">{o.customerPhone}</div><span className="inv-zone">{o.deliveryZone === "INSIDE_DHAKA" ? "Inside Dhaka" : "Outside Dhaka"}</span><div className="inv-addr">{o.shippingAddress}</div></div>
            <div><h4>Payment &amp; Dispatch Info</h4><div>Method: <b>{PAY[o.paymentMethod]}</b></div>{o.transactionId && <div>TrxID: <span className="inv-mono">{o.transactionId}</span></div>}{o.courierTrackingId && <div>Courier tracking ID: <span className="inv-mono">{o.courierTrackingId}</span></div>}{o.orderNote && <div className="inv-addr">Note: {o.orderNote}</div>}</div>
          </section>
          <div className="inv-body">
          <table className="inv-table">
            <thead><tr><th>#</th><th>Item Description</th><th className="r">Qty</th><th className="r">Unit Price (৳)</th><th className="r">Amount (৳)</th></tr></thead>
            <tbody>{o.items.map((i, n) => <tr key={i.id}><td>{n + 1}</td><td>{i.productName}{i.variantLabel && <small> · {i.variantLabel}</small>}</td><td className="r">{i.quantity}</td><td className="r">{i.unitPrice.toLocaleString("en-IN")}</td><td className="r">{i.lineTotal.toLocaleString("en-IN")}</td></tr>)}</tbody>
          </table>
          <div className="inv-totals">
          <div className="inv-stamp"><ArtisanStamp /></div>
          <table className="inv-sum"><tbody>
            {rows.map(([k, v]) => <tr key={k}><td>{k}</td><td className="r">{v}</td></tr>)}
            <tr className="grand"><td>Grand Total</td><td className="r">{taka(o.totalAmount)}</td></tr>
          </tbody></table>
          </div>
          </div>
          <footer className="inv-foot">Thank you for supporting Bangladeshi rural artisans through কুটিরশিল্প.{contact && <> For any order queries, reach us at {contact}.</>}</footer>
        </article>
      </div>
    </div>,
    host,
  );
}
