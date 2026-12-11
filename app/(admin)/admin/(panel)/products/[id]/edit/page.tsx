import { requireAdmin } from "@/lib/guard";
import { displayProduct } from "@/lib/catalog";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import ProductForm from "../../form";
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const id = Number((await params).id);
  const row = Number.isInteger(id)
    ? await db.product.findUnique({
        include: { category: true },
        where: { id },
      })
    : null;
  const p = row && displayProduct(row);
  if (!p) notFound();
  return (
    <main>
      <h1>Edit Product</h1>
      <ProductForm p={p} />
    </main>
  );
}
