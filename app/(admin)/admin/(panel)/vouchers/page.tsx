import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { deleteVoucher, saveVoucher, toggleVoucher } from "./actions";
export const dynamic = "force-dynamic";
function Fields({ v }: { v?: any }) {
  return (
    <>
      {v && <input type="hidden" name="id" value={v.id} />}
      <label>
        Code
        <input
          name="code" minLength={3} maxLength={24} pattern={"[A-Za-z0-9_\\-]{3,24}"} title="3–24 letters, digits, hyphens or underscores"
          defaultValue={v?.code}
          style={{ textTransform: "uppercase" }}
          required
        />
      </label>
      <label>
        Type
        <select
          name="type"
          defaultValue={v?.discountType === "FIXED_BDT" ? "fixed" : "percent"}
        >
          <option value="percent">Percentage (%)</option>
          <option value="fixed">Fixed amount (৳)</option>
        </select>
      </label>
      <label>
        Value
        <input
          name="value" step="0.01"
          type="number"
          min="0.01"
          defaultValue={v?.discountValue}
          required
        />
      </label>
      <label>
        Max discount cap ৳ (0 = none)
        <input
          name="cap"
          type="number"
          min="0"
          defaultValue={v?.maxDiscount ?? 0}
        />
      </label>
      <label>
        Minimum order ৳
        <input
          name="minOrder"
          type="number"
          min="0"
          defaultValue={v?.minOrderAmount ?? 0}
        />
      </label>
      <label>
        Usage limit (0 = unlimited)
        <input
          name="limit"
          type="number"
          min="0"
          defaultValue={v?.usageLimit ?? 0}
        />
      </label>
      <label>
        Expiry date
        <input
          name="expires"
          type="date"
          defaultValue={v?.expiresAt?.toISOString().slice(0, 10)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          name="active"
          defaultChecked={v?.isActive ?? true}
          style={{ display: "inline", width: "auto" }}
        />{" "}
        Active
      </label>
      <button>Save voucher</button>
    </>
  );
}
export default async function Vouchers({searchParams}:{searchParams:Promise<{message?:string}>}) {
  await requireAdmin();

  const {message}=await searchParams;
  const list = await db.voucher.findMany({ orderBy: { id: "desc" } });
  return (
    <main>
      <h1>Vouchers</h1>
      {message && <p role="status" className="card">{message}</p>}
      <details className="card" open={!list.length}>
        <summary>New voucher</summary>
        <form action={saveVoucher}>
          <Fields />
        </form>
      </details>
      {list.map((v) => (
        <div className="card" key={v.id}>
          <b className="price">{v.code}</b> ·{" "}
          {v.discountType === "PERCENTAGE"
            ? `${v.discountValue}%`
            : `৳${v.discountValue}`}{" "}
          · {v.isActive ? "Active" : "Paused"} · used {v.usedCount}
          {v.usageLimit ? ` / ${v.usageLimit}` : ""}
          <div className="actions">
            <form action={toggleVoucher}>
              <input type="hidden" name="id" value={v.id} />
              <button className="icon">
                {v.isActive ? "Pause" : "Activate"}
              </button>
            </form>
            <form action={deleteVoucher}>
              <input type="hidden" name="id" value={v.id} />
              <button className="icon">Archive</button>
            </form>
          </div>
          <details>
            <summary>Edit</summary>
            <form action={saveVoucher}>
              <Fields v={v} />
            </form>
          </details>
        </div>
      ))}
    </main>
  );
}
