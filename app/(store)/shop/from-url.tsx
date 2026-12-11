"use client";
import { useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";
import Shop from "../shop";
// Reads ?q= / ?category= / ?sort= in the browser, so the page itself can be cached (ISR).
export default function ShopFromUrl({ products }: { products: ComponentProps<typeof Shop>["products"] }) {
  const sp = useSearchParams();
  const initial = { q: sp.get("q") ?? undefined, category: sp.get("category") ?? undefined, sort: sp.get("sort") ?? undefined };
  return <Shop key={`${initial.category}-${initial.q}-${initial.sort}`} products={products} initial={initial} />;
}
