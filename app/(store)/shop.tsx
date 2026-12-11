"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import Photo from "@/app/photo";
import { AddToCart } from "@/app/cart";
import type { displayProduct } from "@/lib/catalog";

type P = ReturnType<typeof displayProduct> & { isNew: boolean; best: boolean; search: string };
const taka = (n: number) => "৳" + n.toLocaleString("en-IN");
const cover = (p: P) => p.images.split("\n")[0];
function Mark({ text, term }: { text: string; term: string }) {
  const i = text.toLowerCase().indexOf(term);
  return i < 0 || !term ? <>{text}</> : <>{text.slice(0, i)}<mark>{text.slice(i, i + term.length)}</mark>{text.slice(i + term.length)}</>;
}
export function Card({ p }: { p: P }) {
  return (
        <article className="card product">
          {p.regular > p.price && <span className="badge">{Math.round((1 - p.price / p.regular) * 100)}% OFF</span>}
          <Link className="zoom" href={`/order/${p.slug}`}><Photo src={cover(p)} alt={p.name} /></Link>
          <small>{p.category} · {p.stock === 0 ? "Out of stock" : p.stock <= 5 ? "Low stock" : "In stock"}</small>
          <h3>{p.name}</h3><p className="price"><s>{taka(p.regular)}</s> {taka(p.price)}</p>
          {p.stock > 0 && <AddToCart variants={p.variants} p={{ id: p.id, slug: p.slug, name: p.name, price: p.price, image: cover(p), stock: p.stock }} />}
        </article>
  );
}
export default function Shop({ products, initial }: { products: P[]; initial: { q?: string; category?: string; sort?: string } }) {
  const router = useRouter();
  const [q, setQ] = useState(initial.q ?? "");
  const [category, setCategory] = useState(initial.category ?? "");
  const [sort, setSort] = useState(initial.sort ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = q.trim().normalize("NFC").toLowerCase();
  const matches = products.filter((p) => p.search.includes(term));
  const list = matches.filter((p) => (!category || p.category === category) && (sort !== "new" || p.isNew) && (sort !== "best" || p.best));
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  const hints = term ? [...matches].sort((a, b) => Number(b.name.toLowerCase().includes(term)) - Number(a.name.toLowerCase().includes(term))).slice(0, 6) : [];
  const type = (v: string) => { setQ(v); setOpen(true); setActive(-1); };
  function keys(e: React.KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") setOpen(false);
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && hints.length) {
      e.preventDefault(); setOpen(true);
      setActive((a) => e.key === "ArrowDown" ? (a + 1) % hints.length : (a <= 0 ? hints.length : a) - 1);
    }
    if (e.key === "Enter") { if (open && hints[active]) router.push(`/order/${hints[active].slug}`); else setOpen(false); }
  }
  return (
    <>
      <div className="pills" id="crafts">{["", ...Array.from(new Set(products.map((p) => p.category)))].map((c) => <button type="button" key={c} className={`pill ${category === c ? "on" : ""}`} onClick={() => setCategory(c)}>{c || "All crafts"} ({products.filter((p) => !c || p.category === c).length})</button>)}</div>
      <div className="filterbar">
        <div className="search" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
          <div className="field"><Search size={18} aria-hidden />
          <input value={q} onChange={(e) => type(e.target.value)} onFocus={() => setOpen(true)} onKeyDown={keys} placeholder="Search crafts by name, material, or category..." aria-label="Search crafts" autoComplete="off" />
          {q && <button type="button" className="clear" aria-label="Clear search" onClick={() => type("")}><X size={16} /></button>}
          <span className="count" aria-live="polite">{list.length} {list.length === 1 ? "craft" : "crafts"}</span></div>
          {open && term && <div className="hints">{hints.map((p, i) => <Link key={p.id} href={`/order/${p.slug}`} className={i === active ? "sel" : ""}><span className="thumb"><Photo src={cover(p)} alt="" /></span><span><Mark text={p.name} term={term} /><small>{p.category}</small></span><b className="price">{taka(p.price)}</b></Link>)}{!hints.length && <p>No matching crafts.</p>}</div>}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort or collection"><option value="">Featured</option><option value="new">New Arrivals</option><option value="best">Best Sellers</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option></select>
      </div>
      <h2>{category || "Our crafts"}</h2>
      {!list.length && <p>No crafts match. Try another word, category or collection.</p>}
      <div className="grid">{list.map((p) => (
        <Card p={p} key={p.id} />
      ))}</div>
    </>
  );
}
