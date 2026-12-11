"use client";
import { useState } from "react";
import { Printer } from "lucide-react";
import Invoice from "@/app/(admin)/admin/(panel)/orders/invoice";
export default function CustomerInvoice({ order }: { order: React.ComponentProps<typeof Invoice>["invoice"] }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" onClick={() => setOpen(true)}><Printer size={14} /> View / Print Invoice</button>{open && <Invoice invoice={order} onClose={() => setOpen(false)} />}</>;
}
