"use server";
import { prisma } from "@/lib/prisma";
// Public store contact details only (the same ones shown on the storefront).
export async function getInvoiceStore() {
  const s = await prisma.storeSettings.findUnique({ where: { id: "default" }, select: { contactPhone: true, contactEmail: true, storeAddress: true } });
  return { phone: s?.contactPhone ?? "", email: s?.contactEmail ?? "", address: s?.storeAddress ?? "" };
}
