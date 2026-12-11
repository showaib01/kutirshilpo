import Link from "next/link";
import Photo from "@/app/photo";
import type { getCollections } from "@/lib/products";
const about: [string, string][] = [["kantha", "Layered cloth with running-stitch embroidery."], ["terracotta", "Fired clay for the table and garden."], ["jute", "Woven natural fibre for storage and decor."], ["bamboo", "Split and woven bamboo for the home."], ["handloom", "Cloth woven on hand-operated looms."], ["brass", "Shaped and polished metalware."]];
export default function Tiles({ items }: { items: Awaited<ReturnType<typeof getCollections>> }) {
  return <div className="tiles">{items.map((c) => <Link className="card" key={c.slug} href={`/collections/${c.slug}`}><Photo src={c.cover} alt={c.name} /><h3>{c.name}</h3><p>{about.find(([k]) => c.name.toLowerCase().includes(k))?.[1]}</p><small>{c.count} {c.count === 1 ? "item" : "items"}</small></Link>)}</div>;
}
