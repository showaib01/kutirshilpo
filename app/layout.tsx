import { Fraunces, Plus_Jakarta_Sans, Hind_Siliguri, Inter, JetBrains_Mono } from "next/font/google";
import "./tokens.css";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const heading = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-heading", display: "swap", preload: false });
const bengali = Hind_Siliguri({ subsets: ["bengali"], weight: ["400", "700"], variable: "--font-bengali", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap", preload: false });
export const metadata = { title: { default: "কুটিরশিল্প", template: "%s — কুটিরশিল্প" } };
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[display.variable, heading.variable, bengali.variable, body.variable, mono.variable].join(" ")}>
      <body>{children}</body>
    </html>
  );
}
