import ThemeLogo from "@/components/ThemeLogo";
import Link from "next/link";
import { Facebook } from "lucide-react";
import { db } from "@/lib/db";
import { SITE } from "@/lib/site";
const links = (list: string[][]) => list.map(([href, label]) => <Link key={href} href={href}>{label}</Link>);
export default async function Footer() {
  const s = await db.storeSettings.findUnique({ where: { id: "default" } });
  return <footer className="store-footer"><div className="wrap footer-grid">
    <section><ThemeLogo /><p>Bangladeshi craft, made by hand.</p><a href={SITE.facebook} aria-label="Facebook" target="_blank" rel="noopener noreferrer"><Facebook /></a></section>
    <section><h3>Shop &amp; Explore</h3>{links([["/shop", "All Products"], ["/collections", "Collections"], ["/track-order", "Track Order"], ["/profile", "My Account & Orders"]])}</section>
    <section><h3>Care &amp; Policies</h3>{links([["/about", "About Us"], ["/faq", "FAQs"], ["/contact", "Contact Us"], ["/terms", "Terms & Conditions"], ["/privacy-policy", "Privacy Policy"], ["/return-policy", "Return & Refund Policy"]])}</section>
    <section><h3>Delivery &amp; Support</h3><p>2–5 business days nationwide.</p><p>Cash on Delivery · bKash · Nagad</p>{[s?.contactPhone, s?.contactEmail].filter(Boolean).map((v) => <p key={v}>{v}</p>)}</section>
  </div><div className="wrap bottom"><span>© 2026 কুটিরশিল্প (Kutirshilpo). All rights reserved.</span><span>Developed by <a href={SITE.developer.url} target="_blank" rel="noopener noreferrer">{SITE.developer.name}</a></span></div></footer>;
}
