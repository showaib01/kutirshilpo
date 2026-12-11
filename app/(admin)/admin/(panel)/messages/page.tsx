import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guard";
import { reply, setMessageStatus } from "./actions";
import { Campaign } from "./campaign";
export const dynamic = "force-dynamic";
const STATES = ["UNREAD", "IN_PROGRESS", "RESOLVED"] as const;
export default async function Messages({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; sent?: string; mode?: string }> }) {
  await requireAdmin();
  const s = await searchParams;
  const modes = (on: "inbox" | "campaign") => <div className="pills"><Link className={`pill ${on === "inbox" ? "on" : ""}`} href="/admin/messages">Customer Inquiries</Link><Link className={`pill ${on === "campaign" ? "on" : ""}`} href="/admin/messages?mode=campaign">Send Coupon Campaign</Link></div>;
  if (s.mode === "campaign") {
    const [vouchers, logs] = await Promise.all([
      db.voucher.findMany({ where: { isActive: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] }, orderBy: { createdAt: "desc" }, select: { id: true, code: true, discountType: true, discountValue: true } }),
      db.campaignLog.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    ]);
    return <main><h1>Messages</h1>{modes("campaign")}<Campaign vouchers={vouchers} logs={logs.map((l) => ({ id: l.id, subject: l.subject, couponCode: l.couponCode, sentCount: l.sentCount, failedCount: l.failedCount, createdAt: l.createdAt.toISOString() }))} /></main>;
  }
  const status = STATES.find((x) => x === s.status);
  const q = s.q?.trim();
  const list = await db.contactMessage.findMany({ where: { status, ...(q ? { OR: (["name", "email", "ticketCode"] as const).map((k) => ({ [k]: { contains: q, mode: "insensitive" as const } })) } : {}) }, orderBy: { createdAt: "desc" }, take: 100 });
  return <main><h1>Messages</h1>{modes("inbox")}
    {s.sent && <p role="status">{s.sent === "1" ? "Reply sent." : "Reply not sent or saved. Check your SMTP settings."}</p>}
    <div className="pills">{["", ...STATES].map((x) => <Link key={x} className={`pill ${(status ?? "") === x ? "on" : ""}`} href={x ? `/admin/messages?status=${x}` : "/admin/messages"}>{x ? x.replace("_", " ").toLowerCase() : "all"}</Link>)}</div>
    <form><input name="q" defaultValue={q} placeholder="Search name, email or ticket, then press Enter" /></form>
    {!list.length && <p>No messages here.</p>}
    {list.map((m) => <details className="card order-card" key={m.id}><summary><b className="price">{m.ticketCode}</b> {m.name} · {m.subject} <span className="tag">{m.status}</span></summary>
      <p>{m.email} {m.phone} · {m.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</p><p style={{ whiteSpace: "pre-wrap" }}>{m.message}</p>
      <form action={setMessageStatus} key={m.status}><input type="hidden" name="id" value={m.id} /><select name="status" defaultValue={m.status}>{STATES.map((x) => <option key={x}>{x}</option>)}</select><button>Save status</button></form>
      {m.adminReply && <p style={{ whiteSpace: "pre-wrap" }}><small>Last reply</small><br />{m.adminReply}</p>}
      <form action={reply}><input type="hidden" name="id" value={m.id} /><label>Reply via email<textarea name="reply" required minLength={2} maxLength={4000} rows={4} /></label><button>Send reply</button></form></details>)}
  </main>;
}
