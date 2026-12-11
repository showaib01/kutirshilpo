import { LogOut } from "lucide-react";
import AccountPanels from "./account-panels";
import "./profile.css";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guard";
import { editProfile, logout } from "@/app/account-actions";
import OrderCard from "./order-card";
import PasswordForm from "./password";
import Refresh from "./refresh";
export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const actor = await requireUser();
  const u = await prisma.user.findUniqueOrThrow({
    where: { id: actor.id },
    select: {
      name: true,
      email: true,
      phone: true,
      userCode: true,
      defaultAddress: true,
      defaultZone: true,
    },
  });
  const orders = await prisma.order.findMany({
    where: { userId: actor.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <main className="profile-page">
      <header className="card pf-banner">
        <div><h1>Hi, {u.name}</h1><small>{u.userCode} · {u.phone}</small></div>
        {[["Total Orders", orders.length], ["Delivered", orders.filter((o) => o.status === "DELIVERED").length], ["Saved Address", u.defaultAddress ? "Yes" : "Not set"]].map(([k, v]) => <div key={k}><b>{v}</b><small>{k}</small></div>)}
        <form action={logout} className="pf-signout"><button aria-label="Sign out" title="Sign out"><LogOut size={18} /></button></form>
      </header>
      {(await searchParams).error && (
        <p role="alert">Unable to save. Check your entries.</p>
      )}
      <AccountPanels
        summary={u.defaultAddress ? `${u.defaultZone === "OUTSIDE_DHAKA" ? "Outside" : "Inside"} Dhaka • ${u.defaultAddress}` : "Add delivery address"}
        personal={
          <form className="card pad" action={editProfile}>
        <h2>Personal &amp; Delivery Details</h2>
        <label>
          Name
          <input name="name" defaultValue={u.name} required />
        </label>
        <label>
          Email
          <input name="email" type="email" defaultValue={u.email ?? ""} />
        </label>
        <label>
          Default address
          <textarea
            name="defaultAddress"
            defaultValue={u.defaultAddress ?? ""}
          />
        </label>
        <label>
          Delivery zone
          <select
            name="defaultZone"
            defaultValue={u.defaultZone ?? "INSIDE_DHAKA"}
          >
            <option value="INSIDE_DHAKA">Inside Dhaka</option>
            <option value="OUTSIDE_DHAKA">Outside Dhaka</option>
          </select>
        </label>
        <button>Save profile</button>
      </form>
        }
        security={<section className="card pad"><h2>Change Password</h2><PasswordForm /></section>}
      />
      <h2>My orders</h2>
      <Refresh />
      {!orders.length && <p>No orders yet.</p>}
      {orders.map((o) => <OrderCard o={o} key={o.id} />)}
    </main>
  );
}
