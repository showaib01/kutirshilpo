"use client";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { placeOrder } from "@/app/actions";
import type { Item } from "@/app/cart";
import { Progress, QuantityInput, VoucherBox, taka, useCart } from "@/app/cart";
import { CheckoutInvoice } from "./receipt";
import { Loader2, Trash2 } from "lucide-react";
import { safeImage } from "@/lib/images";
function Submit({ total }: { total: number }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" form="checkout-form" className="confirm" disabled={pending}>
      {pending ? <><Loader2 size={18} className="spin" /> Placing Order...</> : `Confirm Order • ${taka(total)}`}
    </button>
  );
}
export default function Checkout({
  s,defaults,
}: {
  defaults:{name:string;phone:string;defaultAddress:string|null;defaultZone:string|null}|null;
  s: {
    feeIn: number;
    feeOut: number;
    freeFrom: number;
    bkash: string;
    nagad: string;
    bkashType: string;
    nagadType: string;
    payIn: string[];
    payOut: string[];
  };
}) {
  const { items, subtotal, voucher, clear, setQty, remove, count } = useCart();
  const [msg, action] = useActionState(placeOrder, "");
  const [area, setArea] = useState(defaults?.defaultZone==="OUTSIDE_DHAKA"?"out":"in"),
    [choice, setPay] = useState("COD");
  const allowed = area === "in" ? s.payIn : s.payOut;
  const methods = ["COD", "bKash", "Nagad"].filter((m) => (allowed ?? []).includes(m.toUpperCase()));
  const pay = methods.includes(choice) ? choice : (methods[0] ?? "");
  const done = msg.startsWith("Order placed");
  useEffect(() => {
    if (done) clear();
  }, [done]); // eslint-disable-line
  if (done)
    return (
      <p role="status" className="card">
        {msg} <CheckoutInvoice number={msg.match(/ID is (.+)\.$/)?.[1] ?? ""} /> <a href={defaults?"/profile":"/claim"}>{defaults?"View orders":"Claim your profile"}</a>
      </p>
    );
  if (!items.length) return <p>Your cart is empty.</p>;
  const fee = (a: string) =>
      subtotal >= s.freeFrom ? 0 : a === "in" ? s.feeIn : s.feeOut,
    d = voucher?.discount ?? 0;
  const num = pay === "bKash" ? s.bkash : s.nagad;
  return (
    <form id="checkout-form" action={action} className="checkout">
      <div className="card ship">
        <input
          type="hidden"
          name="items"
          value={JSON.stringify(
            items.map((i: Item) => ({
              id: i.id,
              qty: i.qty,
              variant: i.variant,
            })),
          )}
        />
        <input type="hidden" name="voucher" value={voucher?.code ?? ""} />
        <label>
          Full name
          <input name="name" defaultValue={defaults?.name} required />
        </label>
        <label>
          Mobile number
          <input
            name="phone" defaultValue={defaults?.phone} readOnly={!!defaults}
            placeholder="01XXXXXXXXX"
            pattern="01[3-9][0-9]{8}"
            title="Format: 01XXXXXXXXX"
            required
          />
        </label>
        <label>
          Delivery Area
          <select name="area" value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="in">Inside Dhaka</option>
            <option value="out">Outside Dhaka</option>
          </select>
        </label>
        <label>
          Full delivery address
          <textarea
            name="address" defaultValue={defaults?.defaultAddress??""}
            placeholder="House, Road, Area, District"
            required
          />
        </label>
        <label>
          Order note (optional)
          <textarea name="note" />
        </label>
        <span>Payment method</span>
        <div className="opts three">
          {methods.map((m) => (
            <label key={m}>
              <input
                type="radio"
                name="payment"
                value={m}
                checked={pay === m}
                onChange={() => setPay(m)}
              />
              {m === "COD" ? "Cash on Delivery" : m}
            </label>
          ))}
        </div>
        {!methods.includes("COD") && (
          <p role="status">Advance payment via {methods.join(" or ")} is required for orders {area === "in" ? "inside" : "outside"} Dhaka.</p>
        )}
        {pay && pay !== "COD" && (
          <>
            <p>
              Send {taka(subtotal - d + fee(area))} to{" "}
              <b className="price">{num || "the number shown by the shop"}</b> ({pay === "bKash" ? s.bkashType : s.nagadType})
            </p>
            <label>
              TrxID
              <input name="trxId" required />
            </label>
          </>
        )}
      </div>
      <div className="card summary">
        <div className="head"><h2>Order Summary</h2><span className="tag">{count} {count === 1 ? "item" : "items"}</span></div>
        <div className="freebox"><Progress /></div>
        <div className="items">
          {items.map((i: Item) => {
            const key = JSON.stringify([i.id, i.variant ?? ""]);
            return (
              <div className="citem" key={key}>
                <img src={safeImage(i.image) ? i.image : undefined} alt="" />
                <div>
                  <b>{i.name}</b>
                  {i.variant && <span className="tag">{i.variant}</span>}
                  <span className="price">{taka(i.price)}</span>
                  <div className="controls">
                    <QuantityInput value={i.qty} max={i.stock} onChange={(n) => setQty(key, n)} />
                    <button type="button" className="icon" aria-label={`Remove ${i.name}`} onClick={() => remove(key)}><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="vouch" onKeyDown={(e) => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault(); }}>
          <span>Have a voucher code?</span>
          <VoucherBox />
        </div>
        <div className="totals">
          <div className="row"><span>Subtotal</span><span className="price">{taka(subtotal)}</span></div>
          <div className="row"><span>Delivery Charge</span><span className="price">{fee(area) ? taka(fee(area)) : "FREE"}</span></div>
          {d > 0 && <div className="row"><span>Voucher Discount</span><span className="price">-{taka(d)}</span></div>}
          <div className="row grand"><span>Payable Total</span><span className="price">{taka(subtotal - d + fee(area))}</span></div>
        </div>
        {msg && <p role="alert" className="err">{msg}</p>}
        <Submit total={subtotal - d + fee(area)} />
      </div>
    </form>
  );
}
