import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, Truck, Wallet } from "lucide-react";
import { getCollections, getProducts } from "@/lib/products";
import { getSettings } from "@/lib/settings";
import { Card } from "./shop";
import Tiles from "./tiles";
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const query = new URLSearchParams(await searchParams);
  if (query.has("q") || query.has("category")) redirect(`/shop?${query}`);
  const [all, cats, st] = await Promise.all([getProducts(), getCollections(), getSettings()]);
  const hero = st.heroImg || all[0]?.images.split("\n")[0];
  const featured = all.filter((p) => p.featured).slice(0, 4);
  const fresh = all.filter((p) => p.isNew && !featured.includes(p)).slice(0, 4);
  const groups = ([["Featured Crafts", featured], ["New Arrivals", fresh]] as const).filter(([, l]) => l.length);
  return <main>
    <section className="hero"><div><h1>{st.heroTitle}</h1><p>{st.heroSub}</p><Link className="btn" href="/shop">{st.heroBtn}</Link> <Link className="pill" href="/collections">Browse Collections</Link></div>{hero && <img src={hero} alt="Handmade crafts" />}</section>
    <h2>Collections</h2><Tiles items={cats.slice(0, 6)} />
    {(groups.length ? groups : [["Our crafts", all.slice(0, 4)] as const]).map(([title, list]) => <section key={title}><h2>{title}</h2><div className="grid">{list.map((p) => <Card key={p.id} p={p} />)}</div></section>)}
    <p className="center"><Link className="btn" href="/shop">View All Products →</Link></p>
    <div className="pillars">{([[BadgeCheck, "100% Authentic Handmade"], [Truck, "Nationwide Delivery Across Bangladesh"], [Wallet, "Easy Cash on Delivery & MFS"]] as const).map(([Icon, t]) => <div className="card" key={t}><Icon /> <b>{t}</b></div>)}</div>
  </main>;
}
