import { unstable_cache } from "next/cache";
import { db } from "./db";
import { displayProduct } from "./catalog";
import { images } from "./images";
const OPTS = { tags: ["catalog"], revalidate: 60 };
export const getProducts = unstable_cache(async () => {
  const rows = await db.product.findMany({ include: { category: true }, where: { isActive: true, category: { isVisible: true } }, orderBy: [{ isFeatured: "desc" }, { id: "desc" }] });
  return rows.map((p) => ({ ...displayProduct(p), isNew: p.isNewArrival, best: p.isBestSeller,
    search: [p.name, p.category.name, p.tagline, p.description, JSON.stringify(p.specs)].join(" ").normalize("NFC").toLowerCase() }));
}, ["catalog-products"], OPTS);
// Was: include every product row per category just to count them and read one image.
export const getCollections = unstable_cache(async () => {
  const rows = await db.category.findMany({
    where: { isVisible: true }, orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true, imageUrl: true, _count: { select: { products: { where: { isActive: true } } } }, products: { where: { isActive: true }, orderBy: { id: "asc" }, take: 1, select: { images: true } } },
  });
  return rows.map((c) => ({ slug: c.slug, name: c.name, count: c._count.products, cover: c.imageUrl || images(c.products[0]?.images ?? [])[0] || "" }));
}, ["catalog-collections"], OPTS);
export const getProductBySlug = unstable_cache(async (slug: string) => {
  const row = await db.product.findUnique({ include: { category: true }, where: { slug } });
  return row ? { ...displayProduct(row), categoryVisible: row.category.isVisible } : null;
}, ["catalog-product"], OPTS);
