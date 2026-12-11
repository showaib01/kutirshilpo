"use client";
import { useState } from "react";
import { Copy, Printer } from "lucide-react";
import Invoice from "../invoice";
export function PrintInvoice({ order }: { order: React.ComponentProps<typeof Invoice>["invoice"] }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" onClick={() => setOpen(true)}><Printer size={14} /> Print Invoice</button>{open && <Invoice invoice={order} onClose={() => setOpen(false)} />}</>;
}
export function CopyPhone({ phone }: { phone: string }) {
  const [label, setLabel] = useState("Copy");
  return <button type="button" className="icon" onClick={() => navigator.clipboard.writeText(phone).then(() => setLabel("Copied"), () => setLabel("Copy failed"))}><Copy size={14} /> {label}</button>;
}
