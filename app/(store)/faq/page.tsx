import { ChevronDown } from "lucide-react";
import "./faq.css";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Faq() {
  const s = await getSettings();
  const row = await db.storeSettings.findUnique({ where: { id: "default" } });
  const saved = (Array.isArray(row?.faqs) ? row.faqs : []).flatMap((f) => { const x = f as Record<string, string> | null; const q = x?.q ?? x?.question, a = x?.a ?? x?.answer; return q && a ? [[q, a]] : []; });
  const list = saved.length ? saved : [["How long does delivery take?", "2–5 business days nationwide."], ["What is the delivery charge?", `৳${s.feeIn} inside Dhaka and ৳${s.feeOut} outside Dhaka. Free from ৳${s.freeFrom}.`], ["How can I pay?", "Cash on Delivery, bKash or Nagad."], ["Can I return an item?", "See our Return & Refund Policy page."]];
  return <main className="prose faq"><h1>Frequently Asked Questions</h1>{list.map(([q, a]) => <details key={q}><summary><span>{q}</span><ChevronDown size={18} aria-hidden /></summary><div className="faq-answer">{a}</div></details>)}</main>;
}
