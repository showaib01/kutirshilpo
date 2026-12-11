"use server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@/lib/guard";
import { guestCookie, guestDigest } from "@/lib/guest-browser";
// Only the account owner, or the guest browser that placed the order, may read it.
export async function getReceipt(orderNumber: string) {
  const found = await prisma.order.findUnique({ where: { orderNumber: String(orderNumber) }, include: { items: true, user: { select: { claimDigest: true } } } });
  if (!found) return null;
  const { user, ...order } = found;
  const secret = (await cookies()).get(guestCookie(order.userId))?.value;
  const owner = (await currentUser())?.id === order.userId || (!!secret && guestDigest(secret) === user.claimDigest);
  return owner ? { ...order, adminNote: null, date: order.createdAt.toISOString() } : null;
}
