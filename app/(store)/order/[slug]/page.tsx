import { displayProduct } from "@/lib/catalog";
import { notFound } from "next/navigation";
import { db, taka } from "@/lib/db";
import Photo from "@/app/photo";
import { AddToCart } from "@/app/cart";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const row = await db.product.findUnique({
    include: { category: true },
    where: { slug: (await params).slug },
  });
  const p = row && displayProduct(row);
  if (!p || !p.active || !row?.category.isVisible) notFound();
  const imgs = p.images ? p.images.split("\n") : [""];
  return (
    <main>
      <h1>{p.name}</h1>
      <div className="grid">
        {imgs.map((src, i) => (
          <a key={i} href={src || undefined} target="_blank">
            <Photo src={src} alt={p.name} />
          </a>
        ))}
      </div>
      <p className="price">
        <s>{taka(p.regular)}</s> {taka(p.price)} ·{" "}
        {p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
      </p>
      <p>{p.description}</p>
      {p.stock > 0 && (
        <AddToCart
          variants={p.variants}
          withQty
          p={{
            id: p.id,
            slug: p.slug,
            name: p.name,
            price: p.price,
            image: imgs[0],
            stock: p.stock,
          }}
        />
      )}
    </main>
  );
}
