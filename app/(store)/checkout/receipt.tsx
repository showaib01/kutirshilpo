"use client";
import { useEffect, useState } from "react";
import CustomerInvoice from "../profile/customer-invoice";
import { getReceipt } from "./receipt-action";
export function CheckoutInvoice({ number }: { number: string }) {
  const [order, setOrder] = useState<Awaited<ReturnType<typeof getReceipt>>>(null);
  useEffect(() => { getReceipt(number).then(setOrder).catch(() => setOrder(null)); }, [number]);
  return order ? <CustomerInvoice order={order} /> : null;
}
