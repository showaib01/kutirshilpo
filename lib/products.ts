import { db } from "./db";
import { displayProduct } from "./catalog";
export async function getProducts() {
  const rows = await db.product.findMany({ include: { category: true }, where: { isActive: true, category: { isVisible: true } }, orderBy: [{ isFeatured: "desc" }, { id: "desc" }] });
  return rows.map((p) => ({ ...displayProduct(p), isNew: p.isNewArrival, best: p.isBestSeller,
    search: [p.name, p.category.name, p.tagline, p.description, JSON.stringify(p.specs)].join(" ").normalize("NFC").toLowerCase() }));
}
export async function getCollections() {
  const rows = await db.category.findMany({ where: { isVisible: true }, orderBy: { sortOrder: "asc" }, include: { products: { where: { isActive: true } } } });
  return rows.map((c) => ({ slug: c.slug, name: c.name, count: c.products.length, cover: c.imageUrl || displayProduct({ ...c.products[0], images: c.products[0]?.images ?? [], category: c } as Parameters<typeof displayProduct>[0]).images.split("\n")[0] }));
}
