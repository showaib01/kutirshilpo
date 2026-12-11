"use client";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import type { displayProduct } from "@/lib/catalog";
type Product = ReturnType<typeof displayProduct>;
import Photo from "@/app/photo";
import { save } from "./actions";
function Submit() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending}>{pending ? "Saving…" : "Save product"}</button>
  );
}
export default function ProductForm({ p }: { p: Product | null }) {
  const [error, action] = useActionState(save, "");
  const [v, setV] = useState({
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    category: p?.category ?? "",
    regular: String(p?.regular ?? ""),
    price: String(p?.price ?? ""),
    stock: String(p?.stock ?? ""),
    description: p?.description ?? "",
  });
  const [flags, setFlags] = useState({
    featured: p?.featured ?? false,
    active: p?.active ?? true,
  });
  const [images, setImages] = useState(p?.images ? p.images.split("\n") : [""]);
  const field = (k: keyof typeof v, label: string) => (
    <label>
      {label}
      <input
        name={k}
        value={v[k]}
        onChange={(e) =>
          setV({
            ...v,
            [k]: e.target.value,
            ...(k === "name" && !p
              ? {
                  slug: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, ""),
                }
              : {}),
          })
        }
        required
      />
    </label>
  );
  const first = (i: number) =>
    setImages([images[i], ...images.filter((_, j) => j !== i)]);
  return (
    <form action={action} className="editor">
      <div>
        <input type="hidden" name="id" value={p?.id ?? 0} />
        <section className="card">
          <h3>Basic information</h3>
          {field("name", "Name")}
          {field("slug", "Slug (page address)")}
          {field("category", "Category")}{" "}
          <label>
            Full description
            <textarea
              name="description"
              value={v.description}
              onChange={(e) => setV({ ...v, description: e.target.value })}
            />
          </label>
        </section>
        <section className="card">
          <h3>Pricing and inventory</h3>
          {field("regular", "Regular price ৳")}
          {field("price", "Sale price ৳")}
          {field("stock", "Stock")}
        </section>
        <section className="card">
          <h3>Product photos</h3>
          <p>
            Photos: the first is the main photo. In Postimages, copy the{" "}
            <b>Direct link</b> (starts with https://i.postimg.cc/).
          </p>
          {images.map((url, i) => (
            <div key={i}>
              <input
                name="image"
                value={url}
                placeholder="https://i.postimg.cc/…/photo.jpg"
                onChange={(e) =>
                  setImages(
                    images.map((u, j) => (j === i ? e.target.value : u)),
                  )
                }
              />
              <div style={{ width: 120 }}>
                <Photo src={url.trim()} alt="Preview" />
              </div>
              {i > 0 && (
                <button type="button" onClick={() => first(i)}>
                  Make main
                </button>
              )}{" "}
              <button
                type="button"
                onClick={() => setImages(images.filter((_, j) => j !== i))}
              >
                Remove
              </button>
            </div>
          ))}
          <p>
            <button type="button" onClick={() => setImages([...images, ""])}>
              Add photo
            </button>
          </p>
        </section>
        {(["featured", "active"] as const).map((k) => (
          <label key={k}>
            <input
              style={{ display: "inline", width: "auto" }}
              type="checkbox"
              name={k}
              checked={flags[k]}
              onChange={(e) => setFlags({ ...flags, [k]: e.target.checked })}
            />{" "}
            {k === "featured" ? "Featured" : "Visible in shop"}{" "}
          </label>
        ))}
        <p role="alert">{error}</p>
        <Submit />
      </div>
      <aside className="preview">
        <small>Live preview</small>
        <Photo src={images[0]?.trim() ?? ""} alt="Preview" />
        <small>{v.category || "Category"}</small>
        <h3>{v.name || "Product name"}</h3>
        <p className="price">
          ৳{v.price || 0} <s>৳{v.regular || 0}</s>
        </p>
        <small>{Number(v.stock) > 0 ? "In stock" : "Out of stock"}</small>
        <p style={{ whiteSpace: "pre-line" }}>{v.description}</p>
      </aside>
    </form>
  );
}
