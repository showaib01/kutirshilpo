"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export default function Nav() {
  const path = usePathname();
  return <nav className="pillnav" aria-label="Store navigation">{[["/shop", "Shop"], ["/collections", "Collections"], ["/profile", "My account & orders"], ["/about", "About"], ["/faq", "FAQ"], ["/contact", "Contact"]].map(([href, label]) => <Link key={href} href={href} className={path.startsWith(href) ? "active" : ""} aria-current={path === href ? "page" : undefined}>{label}</Link>)}</nav>;
}
