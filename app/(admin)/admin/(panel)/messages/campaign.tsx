"use client";
import { useState, useTransition } from "react";
import { renderCouponHtml } from "@/lib/campaign-template";
import { searchRecipients, sendCampaign } from "./actions";
type V = { id: number; code: string; discountType: "PERCENTAGE" | "FIXED_BDT"; discountValue: number };
type Row = { id: string; name: string; email: string | null; phone: string; totalOrders: number; totalSpent: number; lastOrderAt: string };
type Log = { id: string; subject: string; couponCode: string; sentCount: number; failedCount: number; createdAt: string };
const SORTS = { SPENT: "Highest total spent", ORDERS: "Most orders placed", RECENT: "Most recent purchase", OLDEST: "Oldest purchase" };
const DEFAULT_BODY = "Hi {name},\n\nThank you for being part of the কুটিরশিল্প family. As a small thank-you, use coupon {coupon} on your next order.\n\nWith warmth,\nকুটিরশিল্প";
export function Campaign({ vouchers, logs }: { vouchers: V[]; logs: Log[] }) {
  const [period, setPeriod] = useState("0"), [custom, setCustom] = useState("2"), [minSpent, setMin] = useState("0"), [maxSpent, setMax] = useState(""), [minOrders, setMinO] = useState("1"), [validEmailOnly, setValid] = useState(true), [sort, setSort] = useState<keyof typeof SORTS>("SPENT");
  const [rows, setRows] = useState<Row[] | null>(null), [picked, setPicked] = useState<Set<string>>(new Set()), [msg, setMsg] = useState("");
  const [mode, setMode] = useState<"existing" | "new">(vouchers.length ? "existing" : "new"), [voucherId, setVid] = useState(String(vouchers[0]?.id ?? ""));
  const [nc, setNc] = useState({ code: "", discountType: "PERCENTAGE", discountValue: "10", maxDiscount: "", minOrderAmount: "0", usageLimit: "", expiresAt: "" });
  const [subject, setSubject] = useState("A thank-you from কুটিরশিল্প, {name}"), [body, setBody] = useState(DEFAULT_BODY);
  const [busy, start] = useTransition();
  const months = period === "custom" ? custom : period;
  const code = mode === "existing" ? vouchers.find((v) => String(v.id) === voucherId)?.code ?? "" : nc.code.trim().toUpperCase();
  const summary = `${months === "0" ? "All time" : `Last ${months} mo`}; spent ৳${minSpent || 0}${maxSpent ? `–৳${maxSpent}` : "+"}; ${minOrders}+ orders; ${SORTS[sort]}`;
  const find = () => start(async () => {
    setMsg(""); const r = await searchRecipients({ months, minSpent, maxSpent, minOrders, validEmailOnly, sort });
    if ("error" in r) return setMsg(r.error ?? "");
    setRows(r.rows); setPicked(new Set(r.rows.slice(0, 300).map((x) => x.id)));
  });
  const send = () => { if (!confirm(`Send this email to ${picked.size} customer(s)?`)) return;
    start(async () => {
      const coupon = mode === "existing" ? { mode, voucherId } : { mode, ...nc };
      const r = await sendCampaign({ userIds: [...picked], subject, messageBody: body, filterSummary: summary, coupon });
      setMsg("error" in r ? (r.error ?? "") : `Campaign done: ${r.sentCount} sent, ${r.failedCount} failed (coupon ${r.couponCode}). Reload to see it in the history.`);
    }); };
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const set = (k: keyof typeof nc) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setNc({ ...nc, [k]: e.target.value });
  return <div className="camp">
    <section className="card"><h2>1. Find customers</h2><div className="camp-grid">
      <label>Purchase timeframe<select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="0">All time</option><option value="1">Last 1 month</option><option value="3">Last 3 months</option><option value="6">Last 6 months</option><option value="12">Last 12 months</option><option value="custom">Last X months…</option></select></label>
      {period === "custom" && <label>Months<input type="number" min={1} max={120} value={custom} onChange={(e) => setCustom(e.target.value)} /></label>}
      <label>Min spent ৳<input type="number" min={0} value={minSpent} onChange={(e) => setMin(e.target.value)} /></label>
      <label>Max spent ৳ (optional)<input type="number" min={0} value={maxSpent} onChange={(e) => setMax(e.target.value)} /></label>
      <label>Min orders<input type="number" min={1} value={minOrders} onChange={(e) => setMinO(e.target.value)} /></label>
      <label>Sort by<select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label></div>
      <label className="camp-check"><input type="checkbox" checked={validEmailOnly} onChange={(e) => setValid(e.target.checked)} /> Valid email only</label>
      <button type="button" disabled={busy} onClick={find}>{busy ? "Working…" : "Find customers"}</button></section>
    {rows && <section className="card"><h2>2. Choose recipients ({picked.size} of {rows.length})</h2>
      {!rows.length ? <p>No customers match these filters.</p> : <><p><button type="button" className="icon" onClick={() => setPicked(new Set(rows.slice(0, 300).map((x) => x.id)))}>Select all (max 300)</button> <button type="button" className="icon" onClick={() => setPicked(new Set())}>Clear</button></p>
        <div className="camp-table"><table><thead><tr><th /><th>Name</th><th>Email</th><th>Orders</th><th>Spent</th><th>Last order</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td><input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name}`} /></td><td>{r.name}</td><td>{r.email ?? "—"}</td><td className="price">{r.totalOrders}</td><td className="price">৳{r.totalSpent.toLocaleString("en-IN")}</td><td>{new Date(r.lastOrderAt).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" })}</td></tr>)}</tbody></table></div></>}</section>}
    <section className="card"><h2>3. Coupon & email</h2>
      <div className="pills" style={{ margin: "0 0 12px" }}><button type="button" className={`pill ${mode === "existing" ? "on" : ""}`} onClick={() => setMode("existing")}>Existing voucher</button><button type="button" className={`pill ${mode === "new" ? "on" : ""}`} onClick={() => setMode("new")}>Create new coupon</button></div>
      {mode === "existing" ? (vouchers.length ? <label>Active voucher<select value={voucherId} onChange={(e) => setVid(e.target.value)}>{vouchers.map((v) => <option key={v.id} value={v.id}>{v.code} · {v.discountType === "PERCENTAGE" ? `${v.discountValue}%` : `৳${v.discountValue}`}</option>)}</select></label> : <p>No active vouchers. Create a new coupon.</p>)
        : <div className="camp-grid"><label>Code<input value={nc.code} onChange={set("code")} placeholder="THANKYOU10" /></label><label>Type<select value={nc.discountType} onChange={set("discountType")}><option value="PERCENTAGE">Percentage (%)</option><option value="FIXED_BDT">Fixed (৳)</option></select></label><label>Value<input type="number" min={1} value={nc.discountValue} onChange={set("discountValue")} /></label><label>Max discount ৳<input type="number" min={0} value={nc.maxDiscount} onChange={set("maxDiscount")} /></label><label>Min order ৳<input type="number" min={0} value={nc.minOrderAmount} onChange={set("minOrderAmount")} /></label><label>Usage limit<input type="number" min={1} value={nc.usageLimit} onChange={set("usageLimit")} /></label><label>Expires<input type="date" value={nc.expiresAt} onChange={set("expiresAt")} /></label></div>}
      <label>Subject<input value={subject} maxLength={120} onChange={(e) => setSubject(e.target.value)} /></label>
      <label>Message — use {"{name}"} and {"{coupon}"}<textarea rows={7} maxLength={3000} value={body} onChange={(e) => setBody(e.target.value)} /></label>
      <h3>Preview</h3><iframe className="camp-preview" title="Email preview" sandbox="" srcDoc={renderCouponHtml({ customerName: "Rahim", couponCode: code || "YOURCODE", messageBody: body })} />
      <p role="status">{msg}</p>
      <button type="button" disabled={busy || !picked.size || !code} onClick={send}>{busy ? "Sending…" : `Send to ${picked.size} customer(s)`}</button></section>
    {!!logs.length && <section className="card"><h2>Recent campaigns</h2>{logs.map((l) => <p key={l.id}><b className="price">{l.couponCode}</b> · {l.subject} · {l.sentCount} sent, {l.failedCount} failed · <small>{new Date(l.createdAt).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" })}</small></p>)}</section>}
  </div>;
}
