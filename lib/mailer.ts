import "server-only";
import nodemailer from "nodemailer";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export async function sendMail(to: string | undefined, subject: string, text: string, replyTo?: string) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !to) return false;
  try {
    const port = Number(SMTP_PORT || 587);
    const t = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 8000, socketTimeout: 8000 });
    await t.sendMail({ from: { name: "Kutirshilpo", address: SMTP_USER }, to, replyTo, subject, text, ...branded(emailLayout(`<div style="white-space:pre-wrap">${esc(text)}</div>`)) });
    return true;
  } catch (e) {
    console.error("Email failed:", e instanceof Error ? e.message : e);
    return false;
  }
}

// --- Coupon campaign email (added for /admin/messages → Send Coupon Campaign) ---
import { emailLayout, fill, renderCouponHtml } from "./campaign-template";
import type { Transporter } from "nodemailer";
let campaignTransport: Transporter | undefined;
export async function sendCouponCampaignEmail({ to, customerName, couponCode, subject, messageBody }: { to: string; customerName: string; couponCode: string; subject: string; messageBody: string }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !to) return false;
  try {
    const port = Number(SMTP_PORT || 587);
    const t = (campaignTransport ??= nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, pool: true, maxConnections: 3, connectionTimeout: 8000, socketTimeout: 15000 }) as unknown as Transporter);
    await t.sendMail({
      from: { name: "Kutirshilpo", address: SMTP_USER }, to, replyTo: process.env.CONTACT_RECEIVER_EMAIL,
      subject: fill(subject, customerName, couponCode).replace(/[\r\n]+/g, " ").slice(0, 150),
      text: fill(messageBody, customerName, couponCode), ...branded(renderCouponHtml({ customerName, couponCode, messageBody })),
    });
    return true;
  } catch (e) {
    console.error("Campaign email failed:", e instanceof Error ? e.message : e);
    return false;
  }
}

// Inline emblem as an attachment, because many mail apps block SVG and data URLs.
import { EMBLEM } from "./emblem";
import { prisma } from "./prisma";
function branded(html: string) {
  return { html: html.split(EMBLEM).join("cid:emblem"), attachments: [{ filename: "emblem.png", content: Buffer.from(EMBLEM.split(",")[1], "base64"), cid: "emblem" }] };
}
const money = (n: number) => "৳" + n.toLocaleString("en-IN");
export async function sendOrderEmail(where: { id: number } | { orderNumber: string }, placed = false) {
  try {
    const o = await prisma.order.findUnique({ where, include: { items: true, user: { select: { email: true } } } });
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SITE_URL } = process.env;
    if (!o?.user.email || !SMTP_HOST || !SMTP_USER || !SMTP_PASS) return;
    const inside = o.deliveryZone === "INSIDE_DHAKA";
    const s = await prisma.storeSettings.findUnique({ where: { id: "default" } });
    const notes = {
      PLACED: "Thank you, we received your order.",
      PENDING: "Your order is pending review.",
      CONFIRMED: "Your handcrafted order is confirmed and being prepared.",
      PROCESSING: "Our artisans are carefully preparing and packing your pieces.",
      SHIPPED: `Your order is on its way. ${o.courierTrackingId ? `Tracking ID: ${o.courierTrackingId}. ` : ""}Expected in ${inside ? "2–3" : "3–5"} days.`,
      DELIVERED: "Your order has been delivered. Thank you for supporting handmade work.",
      CANCELLED: `Your order has been cancelled. Need help? ${[s?.contactPhone, s?.contactEmail].filter(Boolean).join(" · ") || "Reply to this email."}`,
    };
    const kind = placed ? "PLACED" : o.status;
    const rows: [string, string][] = [...o.items.map((i): [string, string] => [`${i.quantity} × ${i.productName}${i.variantLabel ? ` (${i.variantLabel})` : ""}`, money(i.lineTotal)]), ["Delivery", money(o.shippingFee)], ...(o.discountAmount ? [["Discount", "-" + money(o.discountAmount)] as [string, string]] : []), ["Grand Total", money(o.totalAmount)]];
    const invoice = kind === "PLACED" || kind === "CONFIRMED";
    const base = (SITE_URL || "http://localhost:3000").replace(/\/$/, "");
    const link = kind === "DELIVERED" ? ["/shop", "Explore more creations"] : ["/profile", "View order & invoice"];
    const html = emailLayout(`<p>Hi ${esc(o.customerName)},</p><p>${esc(notes[kind])}</p><p><b>Order #${esc(o.orderNumber)}</b></p>${invoice ? `<table width="100%" style="border-collapse:collapse;font-size:14px">${rows.map(([k, v]) => `<tr><td style="padding:6px 0;border-bottom:1px solid #E6DFD3">${esc(k)}</td><td align="right" style="border-bottom:1px solid #E6DFD3">${v}</td></tr>`).join("")}</table><p style="font-size:13px">Payment: ${o.paymentMethod}<br>Address: ${esc(o.shippingAddress)}</p>` : ""}<p style="text-align:center"><a href="${esc(base + link[0])}" style="background:#1B4332;color:#fff;border-radius:99px;padding:10px 20px;text-decoration:none">${link[1]}</a></p>`);
    const port = Number(SMTP_PORT || 587);
    const t = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 8000, socketTimeout: 8000 });
    await t.sendMail({ from: { name: "Kutirshilpo", address: SMTP_USER }, to: o.user.email, replyTo: process.env.CONTACT_RECEIVER_EMAIL, subject: `Order ${o.orderNumber}: ${kind.toLowerCase()}`, text: `Hi ${o.customerName},\n${notes[kind]}\n${invoice ? rows.map((r) => r.join(": ")).join("\n") : ""}\n${base + link[0]}`, ...branded(html) });
  } catch (e) {
    console.error("Order email failed:", e instanceof Error ? e.message : e);
  }
}
