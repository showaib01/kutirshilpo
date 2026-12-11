import ThemeLogo from "@/components/ThemeLogo";
import Link from "next/link";
import Nav from "./nav";
import Footer from "./footer";
import Theme from "@/app/theme";
import { CartButton, CartProvider } from "@/app/cart";
import { getSettings } from "@/lib/settings";
export const dynamic = "force-dynamic";
export default async function Store({
  children,
}: {
  children: React.ReactNode;
}) {
  const s = await getSettings();
  return (
    <CartProvider cfg={{ freeFrom: Number(s.freeFrom) }}>
      {s.announceOn === "1" && (
        <div
          className="announce"
          style={{ background: s.announceBg, color: s.announceFg }}
        >
          {s.announce}
        </div>
      )}
      <header className="wrap store-header">
        <Link className="brand" href="/" aria-label="কুটিরশিল্প"><ThemeLogo /></Link>
        <nav>
          <CartButton />
          <Theme />
        </nav>
      </header>
      <Nav />
      <div className="wrap">
        <p className="strip">
          Free shipping on orders ৳{Number(s.freeFrom).toLocaleString("en-IN")}+
        </p>
        {children}
      </div>
      <Footer />
    </CartProvider>
  );
}
