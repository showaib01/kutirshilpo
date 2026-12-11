import { getProducts } from "@/lib/products";
import Shop from "../shop";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; sort?: string }> }) {
  const s = await searchParams;
  return <main><h1>Shop</h1><Shop key={`${s.category}-${s.q}-${s.sort}`} products={await getProducts()} initial={s} /></main>;
}
