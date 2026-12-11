"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { safeImage } from "@/lib/images";
import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guard";
function done(): never {
  revalidatePath("/", "layout");
  revalidateTag("catalog");
  redirect("/admin/products");
}

export async function save(_: string, f: FormData) {
  await requireAdmin();
  const get = (k: string) => String(f.get(k) ?? "").trim();
  const id = Number(get("id"));
  const name = get("name"),
    category = get("category"),
    slug = get("slug").toLowerCase();
  const regular = Number(get("regular")),
    price = Number(get("price")),
    stock = Number(get("stock"));
  const images = f
    .getAll("image")
    .map((v) => String(v).trim())
    .filter(Boolean);
  if (!name || !category) return "Enter a name and category.";
  if (!/^[a-z0-9-]+$/.test(slug))
    return "Slug can use English letters, numbers and hyphens only.";
  if (
    ![regular, price, stock].every(Number.isInteger) ||
    price < 1 ||
    regular < price ||
    stock < 0
  )
    return "Check prices and stock. Sale price cannot exceed regular price.";
  if (images.some((u) => !safeImage(u)))
    return "Each photo needs a direct https link ending in .jpg, .jpeg, .png or .webp.";
  const clash = await db.product.findUnique({ where: { slug } });
  if (clash && clash.id !== id)
    return "Another product already uses that slug.";
  const data = {
    name,
    category: {
      connectOrCreate: {
        where: { slug: category.toLowerCase().replace(/ +/g, "-") },
        create: {
          name: category,
          slug: category.toLowerCase().replace(/ +/g, "-"),
        },
      },
    },
    slug,
    regularPrice: regular,
    salePrice: price,
    stock,
    images,
    description: get("description"),
    isFeatured: f.has("featured"),
    isActive: f.has("active"),
  };
  if (id) await db.product.update({ where: { id }, data });
  else await db.product.create({ data: { ...data, sku: randomUUID() } });
  done();
}
export async function duplicate(f: FormData) {
  await requireAdmin();
  const { id, ...p } = await db.product.findUniqueOrThrow({
    where: { id: Number(f.get("id")) },
  });
  await db.product.create({
    data: {
      ...p,
      images: p.images ?? [],
      specs: p.specs ?? {},
      variants: p.variants ?? [],
      sku: randomUUID(),
      slug: `${p.slug}-${Date.now()}`,
      name: `${p.name} (copy)`,
      isActive: false,
    },
  });
  done();
}
export async function remove(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  if (await db.orderItem.count({ where: { productId: id } }))
    await db.product.update({ where: { id }, data: { isActive: false } });
  else await db.product.delete({ where: { id } });
  done();
}
export async function quick(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id")),
    price = Number(f.get("price")),
    stock = Number(f.get("stock"));
  const p = await db.product.findUniqueOrThrow({ where: { id } });
  if (
    Number.isInteger(price) &&
    Number.isInteger(stock) &&
    price > 0 &&
    price <= p.regularPrice &&
    stock >= 0
  )
    await db.product.update({
      where: { id },
      data: { salePrice: price, stock, isActive: f.has("active") },
    });
  done();
}
