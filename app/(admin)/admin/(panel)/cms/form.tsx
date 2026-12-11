"use client";
import { startTransition, useActionState, useState } from "react";
import { safeImage } from "@/lib/images";
import type { getSettings } from "@/lib/settings";
import { saveCms } from "./actions";
type S = Awaited<ReturnType<typeof getSettings>>;
export default function CmsForm({ s }: { s: S }) {
  const [msg, action, pending] = useActionState(saveCms, "");
  const [v, setV] = useState(s);
  const field = (k: "announce" | "announceBg" | "announceFg" | "heroTitle" | "heroSub" | "heroBtn" | "heroImg" | "feeIn" | "feeOut" | "freeFrom" | "bkash" | "nagad", label: string, type = "text") => (
    <label>{label}<input name={k} type={type} min={type === "number" ? 0 : undefined} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>
  );
  const colour = (k: "announceBg" | "announceFg", label: string) => <div className="cms-colour">{field(k, label)}<input type="color" aria-label={`${label} picker`} value={/^#[a-f\d]{6}$/i.test(v[k]) ? v[k] : "#000000"} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>;
  const image = safeImage(v.heroImg) ? v.heroImg : "";
  return (
    <form className="cms" onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); }}>
      <div>
        <section className="card"><h2>Top Announcement Bar</h2><label className="cms-check"><input type="checkbox" role="switch" name="announceOn" checked={v.announceOn === "1"} onChange={(e) => setV({ ...v, announceOn: e.target.checked ? "1" : "0" })} /> Show bar</label>{field("announce", "Announcement Text")}<div className="cms-two">{colour("announceBg", "Background #RRGGBB")}{colour("announceFg", "Text colour #RRGGBB")}</div></section>
        <section className="card"><h2>Hero Banner &amp; Copy</h2>{field("heroTitle", "Hero Headline")}{field("heroSub", "Subtitle")}{field("heroBtn", "Button Text")}{field("heroImg", "Banner Image URL (postimages.org direct link)")}{image ? <img className="cms-thumb" src={image} alt="Banner preview" /> : v.heroImg && <small>This link can’t be previewed. Use a Postimages direct link.</small>}</section>
        <section className="card"><h2>Shipping &amp; Zone Payment Rules</h2><div className="cms-two">{field("feeIn", "Inside Dhaka fee ৳", "number")}{field("feeOut", "Outside Dhaka fee ৳", "number")}</div>{field("freeFrom", "Free delivery from ৳", "number")}
          <div className="cms-two">{([["payIn", "Inside Dhaka allowed"], ["payOut", "Outside Dhaka allowed"]] as const).map(([k, title]) => <fieldset key={k}><legend>{title}</legend>{([["COD", "Cash on Delivery"], ["BKASH", "bKash"], ["NAGAD", "Nagad"]] as const).map(([m, l]) => <label className="cms-check" key={m}><input type="checkbox" name={k} value={m} defaultChecked={s[k].includes(m)} /> {l}</label>)}</fieldset>)}</div></section>
        <section className="card"><h2>Payment Account Numbers</h2>{([["bkash", "bkashType", "bKash"], ["nagad", "nagadType", "Nagad"]] as const).map(([n, t, l]) => <div className="cms-two" key={n}>{field(n, `${l} Number`)}<label>{l} Type<select name={t} value={v[t]} onChange={(e) => setV({ ...v, [t]: e.target.value })}>{["Personal", "Merchant", "Agent"].map((x) => <option key={x}>{x}</option>)}</select></label></div>)}</section>
        <button disabled={pending}>{pending ? "Saving…" : "Save Changes"}</button>
        {msg && !pending && <div className="toast" role="status">{msg}</div>}
      </div>
      <div className="card cms-preview"><small>Live preview</small>
        {v.announceOn === "1" && <div style={{ background: v.announceBg, color: v.announceFg, textAlign: "center", padding: 6, fontSize: 12 }}>{v.announce}</div>}
        <p className="brand">কুটিরশিল্প</p><div className="cms-hero"><h3>{v.heroTitle}</h3><p>{v.heroSub}</p><span className="btn">{v.heroBtn}</span>{image && <img src={image} alt="" />}</div></div>
    </form>
  );
}
