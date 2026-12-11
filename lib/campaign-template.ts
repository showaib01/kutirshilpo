import { EMBLEM } from "./emblem";
// Client-safe on purpose: used by the server mailer and by the live preview in the admin UI.
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const fill = (t: string, name: string, coupon: string) => t.replace(/\{name\}/gi, () => name).replace(/\{coupon\}/gi, () => coupon);
export function renderCouponHtml(o: { customerName: string; couponCode: string; messageBody: string }) {
  const body = esc(fill(o.messageBody, o.customerName, o.couponCode)).replace(/\n/g, "<br>");
  return emailLayout(`${body}<div style="margin:24px 0;text-align:center;border:2px dashed #C86D51;border-radius:14px;padding:16px;background:#F2ECE1"><div style="font-size:12px;letter-spacing:2px;color:#5C665E">YOUR COUPON</div><div style="font:700 28px 'Courier New',monospace;color:#1B4332;letter-spacing:3px">${esc(o.couponCode)}</div></div><p style="font-size:13px;color:#5C665E;margin:0">Enter this code at checkout. Handmade in Bangladesh.<br>You are receiving this because you ordered from কুটিরশিল্প.</p>`);
}
export function emailLayout(content: string) {
  return `<!doctype html><html><body style="margin:0;background:#F9F6F0;padding:24px 12px;font-family:Arial,'Hind Siliguri',sans-serif;color:#18261E"><div style="max-width:520px;margin:auto;background:#FFFFFF;border:1px solid #E6DFD3;border-radius:18px;overflow:hidden"><div style="background:#1B4332;color:#F9F6F0;text-align:center;padding:20px"><img src="${EMBLEM}" width="44" height="44" alt="" style="vertical-align:middle"> <span style="font-size:26px;font-weight:700;vertical-align:middle">কুটিরশিল্প</span><div style="font-size:10px;letter-spacing:2px;margin-top:6px">KUTIRSHILPO • HANDCRAFTED CROCHET</div></div><div style="padding:24px;line-height:1.6">${content}</div></div></body></html>`;
}
