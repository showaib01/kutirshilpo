import type { Product, Category } from "@prisma/client";
import { images } from "./images";
export function displayProduct(p: Product & { category: Category }) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    category: p.category.name,
    regular: p.regularPrice,
    price: p.salePrice,
    stock: p.stock,
    description: p.description,
    images: images(p.images).join("\n"),
    active: p.isActive,
    featured: p.isFeatured,
    variants: Array.isArray(p.variants)
      ? p.variants.flatMap((v) =>
          v &&
          typeof v === "object" &&
          !Array.isArray(v) &&
          typeof v.label === "string" &&
          typeof v.price === "number"
            ? [{ label: v.label, price: v.price }]
            : [],
        )
      : [],
  };
}
