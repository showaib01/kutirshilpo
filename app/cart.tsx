"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { safeImage } from "@/lib/images";
import Link from "next/link";
import { ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { checkVoucher } from "@/app/actions";
export type Item = {
  variant?: string;
  id: number;
  slug: string;
  name: string;
  price: number;
  image: string;
  stock: number;
  qty: number;
};
type Cfg = { freeFrom: number };
type V = { code: string; discount: number } | null;
const itemKey = (i: Pick<Item, "id" | "variant">) =>
  JSON.stringify([i.id, i.variant ?? ""]);
const Ctx = createContext<any>(null);
export const useCart = () => useContext(Ctx);
export const taka = (n: number) => "৳" + n.toLocaleString("en-IN");
export function CartProvider({
  cfg,
  children,
}: {
  cfg: Cfg;
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<Item[]>([]),
    [open, setOpen] = useState(false),
    [voucher, setV] = useState<V>(null),
    [vErr, setErr] = useState(""),
    [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem("ks-cart") || "[]"));
      setV(JSON.parse(localStorage.getItem("ks-voucher") || "null"));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      localStorage.setItem("ks-cart", JSON.stringify(items));
      localStorage.setItem("ks-voucher", JSON.stringify(voucher));
    }
  }, [items, voucher, ready]);
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  useEffect(() => {
    if (voucher)
      checkVoucher(
        voucher.code,
        items.map(({ id, qty, variant }) => ({ id, qty, variant })),
      ).then((r) => {
        if ("error" in r) {
          setV(null);
          setErr(r.error ?? "");
        } else if (r.discount !== voucher.discount)
          setV({ code: r.code!, discount: r.discount! });
      });
  }, [items]); // eslint-disable-line
  const add = (it: Omit<Item, "qty">, qty = 1) => {
    setItems((l) => {
      const f = l.find((x) => itemKey(x) === itemKey(it));
      return f
        ? l.map((x) =>
            x === f ? { ...x, qty: Math.min(50, it.stock, x.qty + qty) } : x,
          )
        : [...l, { ...it, qty: Math.min(50, it.stock, qty) }];
    });
    setOpen(true);
  };
  const setQty = (key: string, qty: number) =>
    setItems((l) => l.map((x) => (itemKey(x) === key ? { ...x, qty } : x)));
  const remove = (key: string) =>
    setItems((l) => l.filter((x) => itemKey(x) !== key));
  const apply = async (code: string) => {
    setErr("");
    const r = await checkVoucher(
      code,
      items.map(({ id, qty, variant }) => ({ id, qty, variant })),
    ).catch(() => ({error:"Could not check the voucher. Please try again."}));
    if ("error" in r) setErr(r.error ?? "");
    else setV({ code: r.code!, discount: r.discount! });
  };
  const clear = () => {
    setItems([]);
    setV(null);
  };
  return (
    <Ctx.Provider
      value={{
        items,
        subtotal,
        voucher,
        vErr,
        add,
        setQty,
        remove,
        apply,
        removeVoucher: () => setV(null),
        clear,
        open,
        setOpen,
        freeFrom: cfg.freeFrom,
        count: items.reduce((a, i) => a + i.qty, 0),
      }}
    >
      {children}
      <Drawer />
    </Ctx.Provider>
  );
}
export function QuantityInput({
  value,
  max,
  onChange,
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const [txt, setTxt] = useState(String(value));
  useEffect(() => setTxt(String(value)), [value]);
  const commit = (raw: string) => {
    const n = parseInt(raw, 10);
    const v =
      !Number.isFinite(n) || n < 1
        ? 1
        : Math.min(n, Math.min(50, Math.max(max, 1)));
    setTxt(String(v));
    onChange(v);
  };
  return (
    <span className="qty">
      <button
        type="button"
        aria-label="Decrease"
        onClick={() => commit(String(value - 1))}
      >
        −
      </button>
      <input
        inputMode="numeric"
        aria-label="Quantity"
        value={txt}
        onChange={(e) => setTxt(e.target.value.replace(/\D/g, ""))}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(txt);
          }
        }}
      />
      <button
        type="button"
        aria-label="Increase"
        onClick={() => commit(String(value + 1))}
      >
        +
      </button>
    </span>
  );
}
export function Progress() {
  const { subtotal, freeFrom } = useCart();
  const left = freeFrom - subtotal;
  return (
    <div>
      <p style={{ margin: "0 0 6px" }}>
        {left > 0
          ? `Add ${taka(left)} more to unlock FREE delivery!`
          : "You've unlocked FREE delivery!"}
      </p>
      <div className="bar">
        <i
          style={{ width: Math.min(100, (subtotal / freeFrom) * 100) + "%" }}
        />
      </div>
    </div>
  );
}
export function VoucherBox() {
  const { voucher, vErr, apply, removeVoucher } = useCart();
  const [c, setC] = useState("");
  const [busy, setBusy] = useState(false);
  if (voucher)
    return (
      <span className="ok">
        <Tag size={16} />
        {voucher.code} applied — You saved {taka(voucher.discount)}!
        <button
          type="button"
          className="icon"
          aria-label="Remove voucher"
          onClick={removeVoucher}
        >
          <X size={14} />
        </button>
      </span>
    );
  return (
    <div>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          style={{ margin: 0, textTransform: "uppercase" }}
          placeholder="Promo code"
          value={c}
          onChange={(e) => setC(e.target.value)}
        />
        <button
          type="button"
          disabled={!c || busy}
          onClick={async () => {
            setBusy(true);
            try { await apply(c); } finally { setBusy(false); }
          }}
        >
          Apply
        </button>
      </div>
      {vErr && <small className="err">{vErr}</small>}
    </div>
  );
}
export function Lines() {
  const { items, setQty, remove } = useCart();
  return (
    <>
      {items.map((i: Item) => (
        <div className="line" key={itemKey(i)}>
          <img
            className="photo"
            src={safeImage(i.image) ? i.image : undefined}
            alt={i.name}
          />
          <div>
            <b>
              {i.name} {i.variant}
            </b>
            <div className="row price">
              <span>{taka(i.price * i.qty)}</span>
              <button
                type="button"
                className="icon"
                aria-label="Remove"
                onClick={() => remove(itemKey(i))}
              >
                <Trash2 size={16} />
              </button>
            </div>
            <QuantityInput
              value={i.qty}
              max={i.stock}
              onChange={(n) => setQty(itemKey(i), n)}
            />
          </div>
        </div>
      ))}
    </>
  );
}
function Drawer() {
  const { open, setOpen, items, subtotal, voucher } = useCart();
  if (!open) return null;
  return (
    <>
      <div className="drawer-bg" onClick={() => setOpen(false)} />
      <aside className="drawer" role="dialog" aria-label="Cart">
        <div className="row">
          <h2 style={{ margin: 0 }}>Your cart</h2>
          <button
            className="icon"
            aria-label="Close"
            onClick={() => setOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        <Progress />
        {!items.length && <p>Your cart is empty.</p>}
        <Lines />
        {!!items.length && (
          <>
            <VoucherBox />
            <div className="row">
              <b>Subtotal</b>
              <b className="price">
                {taka(subtotal - (voucher?.discount ?? 0))}
              </b>
            </div>
            <Link
              className="btn"
              style={{ textAlign: "center" }}
              href="/checkout"
              onClick={() => setOpen(false)}
            >
              Checkout
            </Link>
          </>
        )}
      </aside>
    </>
  );
}
export function CartButton() {
  const { count, setOpen } = useCart();
  return (
    <button
      type="button"
      className="icon cartbtn"
      aria-label="Open cart"
      onClick={() => setOpen(true)}
    >
      <ShoppingBag size={18} />
      {count > 0 && <b>{count}</b>}
    </button>
  );
}
export function AddToCart({
  p,
  withQty,
  variants = [],
}: {
  variants?: { label: string; price: number }[];
  p: Omit<Item, "qty">;
  withQty?: boolean;
}) {
  const { add } = useCart();
  const [q, setQ] = useState(1);
  const [label, setLabel] = useState(variants[0]?.label ?? "");
  const selected = variants.find((v) => v.label === label);
  const item = selected
    ? { ...p, variant: selected.label, price: selected.price }
    : p;
  if (variants.length && !withQty)
    return <Link href={"/order/" + p.slug}>Choose variant</Link>;
  if (!withQty)
    return (
      <button
        type="button"
        className="qa"
        aria-label={`Add ${p.name} to cart`}
        onClick={() => add(p)}
      >
        <ShoppingBag size={18} />
      </button>
    );
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      {variants.length > 0 && (
        <select
          aria-label="Variant"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        >
          {variants.map((v) => (
            <option key={v.label} value={v.label}>
              {v.label} · {taka(v.price)}
            </option>
          ))}
        </select>
      )}
      <QuantityInput value={q} max={p.stock} onChange={setQ} />
      <button type="button" onClick={() => add(item, q)}>
        Add to cart
      </button>
    </div>
  );
}
