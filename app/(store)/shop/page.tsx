import { Suspense } from "react";
import { getProducts } from "@/lib/products";
import Shop from "../shop";
import ShopFromUrl from "./from-url";
export const revalidate = 60; // ISR: rebuilt at most once a minute, served from the CDN/cache in between
export default async function Page() {
  const products = await getProducts();
  return <main><h1>Shop</h1><Suspense fallback={<Shop products={products} initial={{}} />}><ShopFromUrl products={products} /></Suspense></main>;
}
