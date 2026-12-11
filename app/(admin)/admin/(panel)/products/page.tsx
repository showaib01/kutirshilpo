import { requireAdmin } from "@/lib/guard";
import { displayProduct } from "@/lib/catalog";
import Link from "next/link";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { db, taka } from "@/lib/db";
import Photo from "@/app/photo";
import { duplicate, remove, quick } from "./actions";
export const dynamic = "force-dynamic";
export default async function Products({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  await requireAdmin();

  const s = await searchParams;
  const all = (
    await db.product.findMany({
      include: { category: true },
      orderBy: { id: "desc" },
    })
  ).map(displayProduct);
  const list = all.filter(
    (p) =>
      (!s.category || p.category === s.category) &&
      p.name.toLowerCase().includes((s.q ?? "").toLowerCase()),
  );
  return (
    <main>
      <div className="head">
        <h1>
          All Products <span className="pill price">{all.length}</span>
        </h1>
        <Link className="btn" href="/admin/products/new">
          <Plus size={18} /> Add New Product
        </Link>
      </div>
      <form key={s.category ?? ""}>
        <input type="hidden" name="category" value={s.category ?? ""} />
        <input
          name="q"
          defaultValue={s.q}
          placeholder="Search products, then press Enter"
        />
      </form>
      <div className="pills">
        {["", ...Array.from(new Set(all.map((p) => p.category)))].map((c) => (
          <Link
            key={c}
            className={`pill ${(s.category ?? "") === c ? "on" : ""}`}
            href={
              c
                ? `/admin/products?category=${encodeURIComponent(c)}`
                : "/admin/products"
            }
          >
            {c || "All"}
          </Link>
        ))}
      </div>
      {!list.length && <p>No products match.</p>}
      <div className="grid">
        {list.map((x) => (
          <article className="card product" key={x.id}>
            {x.regular > x.price && (
              <span className="badge">
                {Math.round((1 - x.price / x.regular) * 100)}% OFF
              </span>
            )}
            <div className="zoom">
              <Photo src={x.images.split("\n")[0]} alt={x.name} />
            </div>
            <small>
              {x.category} · {x.stock ? `${x.stock} in stock` : "Out of stock"}
              {!x.active && " · Hidden"}
            </small>
            <h3>{x.name}</h3>
            <p className="price">
              {taka(x.price)} <s>{taka(x.regular)}</s>
            </p>
            <div className="actions">
              <Link
                className="icon"
                href={`/admin/products/${x.id}/edit`}
                aria-label="Edit"
              >
                <Pencil size={18} />
              </Link>
              <form action={duplicate}>
                <input type="hidden" name="id" value={x.id} />
                <button className="icon" aria-label="Duplicate">
                  <Copy size={18} />
                </button>
              </form>
            </div>
            <details>
              <summary>Quick price and stock</summary>
              <form action={quick} key={`${x.price}-${x.stock}-${x.active}`}>
                <input type="hidden" name="id" value={x.id} />
                <label>
                  Sale price ৳
                  <input
                    name="price"
                    type="number"
                    min="1"
                    max={x.regular}
                    defaultValue={x.price}
                  />
                </label>
                <label>
                  Stock
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    defaultValue={x.stock}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={x.active}
                    style={{ display: "inline", width: "auto" }}
                  />{" "}
                  Visible in shop
                </label>
                <button>Save</button>
              </form>
            </details>
            <details>
              <summary>
                <Trash2 size={16} /> Delete
              </summary>
              <form action={remove}>
                <input type="hidden" name="id" value={x.id} />
                <p>Products with orders are hidden instead.</p>
                <button>Confirm delete</button>
              </form>
            </details>
          </article>
        ))}
      </div>
    </main>
  );
}
