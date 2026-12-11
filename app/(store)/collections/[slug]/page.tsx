import { notFound } from "next/navigation";
import { getCollections, getProducts } from "@/lib/products";
import Shop from "../../shop";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = (await getCollections()).find((x) => x.slug === slug);
  if (!c) notFound();
  return <main><h1>{c.name}</h1><Shop key={slug} products={(await getProducts()).filter((p) => p.category === c.name)} initial={{}} /></main>;
}
