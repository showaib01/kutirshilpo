import ThemeLogo from "@/components/ThemeLogo";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guard";
import Link from "next/link";
import {
  LayoutDashboard,
  LogOut,
  Mail,
  Package,
  Palette,
  ShoppingBag,
  TicketPercent,
} from "lucide-react";
import Theme from "@/app/theme";
import { logout } from "@/app/account-actions";
export default async function Panel({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  const unread = await db.contactMessage.count({ where: { status: "UNREAD" } });

  return (
    <div className="shell">
      <aside>
        <ThemeLogo height={36} />
        <Link href="/admin">
          <LayoutDashboard size={18} />
          Dashboard
        </Link>
        <Link href="/admin/orders">
          <ShoppingBag size={18} />
          Orders
        </Link>
        <Link href="/admin/products">
          <Package size={18} />
          Products
        </Link>
        <Link href="/admin/vouchers">
          <TicketPercent size={18} />
          Vouchers
        </Link>
        <Link href="/admin/cms">
          <Palette size={18} />
          Storefront CMS
        </Link>
        <Link href="/admin/messages">
          <Mail size={18} />
          Messages{unread > 0 && <span className="tag">{unread}</span>}
        </Link>
        <form action={logout}>
          <button className="icon">
            <LogOut size={18} /> Sign out
          </button>
        </form>
      </aside>
      <div>
        <div className="topbar">
          <Theme />
        </div>
        {children}
      </div>
    </div>
  );
}
