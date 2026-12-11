import { db } from "@/lib/db";
import { SITE } from "@/lib/site";
import { send } from "./actions";
export const dynamic = "force-dynamic";
export default async function Contact({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;
  const s = await db.storeSettings.findUnique({ where: { id: "default" } });
  const info = [["Phone", s?.contactPhone], ["Email", s?.contactEmail], ["Address", s?.storeAddress], ["Hours", SITE.supportHours]].filter(([, v]) => v);
  return <main><h1>Contact Us</h1><div className="two">
    <section><h2>Store and artisan support</h2>{info.map(([k, v]) => <p key={k}><small>{k}</small><br />{v}</p>)}<a href={s?.facebookUrl || SITE.facebook} target="_blank" rel="noopener noreferrer">Official Facebook page</a></section>
    <form className="card pad" action={send}>
      <label>Full name<input name="name" required minLength={2} maxLength={80} /></label>
      <label>Email address<input name="email" type="email" required maxLength={120} /></label>
      <label>Phone number (optional)<input name="phone" pattern="01[3-9][0-9]{8}" placeholder="01XXXXXXXXX" /></label>
      <label>Subject<select name="subject">{["Order Inquiry", "Custom Craft Request", "Delivery & Payment", "General Question"].map((o) => <option key={o}>{o}</option>)}</select></label>
      <label>Message<textarea name="message" rows={5} required minLength={5} maxLength={2000} /></label>
      {state && <p role="status">{state.startsWith("MSG-") ? `Message received. Your reference is ${state}.` : state === "limit" ? "Too many messages right now. Please try again later." : "Please check your details and try again."}</p>}
      <button>Send message</button></form></div></main>;
}
