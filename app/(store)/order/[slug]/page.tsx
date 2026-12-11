import { getProductBySlug } from "@/lib/products";
import { notFound } from "next/navigation";
import { taka } from "@/lib/db";
import Photo from "@/app/photo";
import { AddToCart } from "@/app/cart";
export const revalidate = 60;
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await getProductBySlug((await params).slug);
  if (!p || !p.active || !p.categoryVisible) notFound();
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
