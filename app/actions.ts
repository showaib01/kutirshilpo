"use server";
import { after } from "next/server";
import { sendOrderEmail } from "@/lib/mailer";
import { cookies } from "next/headers";
import {guestCookie,guestLifetime} from "@/lib/guest-browser";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { currentUser, requireAdmin } from "@/lib/guard";
import { cart, checkout, fields } from "@/lib/validators";
import { priceLines, voucherQuote, submit, CheckoutError } from "@/lib/store";
import { STATUS } from "@/lib/db";
export async function checkVoucher(code: string, items: unknown) {
  try {
    const parsed = cart.parse(items);
    const lines = await priceLines(prisma, parsed, false);
    const quote = await voucherQuote(
      prisma,
      z.string().trim().max(24).toUpperCase().parse(code),
      lines.reduce((s, l) => s + l.lineTotal, 0),
    );
    return { code: quote.v.code, discount: quote.discount };
  } catch (e) {
    return { error: e instanceof CheckoutError ? e.message : "Voucher unavailable for this cart." };
  }
}
export async function placeOrder(_: string, f: FormData) {
  try {
    const raw = fields(f);
    const input = checkout.parse({
      ...raw,
      items: JSON.parse(String(raw.items)),
    });
    const order = await submit(input, await currentUser());
    if(order.guest) (await cookies()).set(guestCookie(order.guest.id),order.guest.secret,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:guestLifetime});
    after(() => sendOrderEmail({ orderNumber: order.number }, true));
    return "Order placed. Your order ID is " + order.number + ".";
  } catch (e) {
    return e instanceof CheckoutError
      ? e.message
      : "Order could not be placed. Check details, stock and voucher eligibility.";
  }
}
export async function setStatus(f: FormData) {
  await requireAdmin();
  const id = z.coerce.number().int().positive().parse(f.get("id"));
  const status = z.enum(STATUS).parse(f.get("status"));
  const paymentStatus = z
    .enum(["UNPAID", "PAID", "PENDING_VERIFICATION", "FAILED"])
    .parse(f.get("paymentStatus"));
  const courierTrackingId = z.string().max(120).parse(f.get("tracking"));
  const before = await prisma.order.findUnique({ where: { id }, select: { status: true } });
  await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: { id, status: { not: "CANCELLED" } },
      data: { status, paymentStatus, courierTrackingId },
    });
    if (changed.count && status === "CANCELLED") {
      for (const line of await tx.orderItem.findMany({
        where: { orderId: id },
        orderBy: { productId: "asc" },
      }))
        await tx.product.update({
          where: { id: line.productId },
          data: { stock: { increment: line.quantity } },
        });
    }
  });
  if (before && before.status !== "CANCELLED" && before.status !== status) after(() => sendOrderEmail({ id }));
  revalidatePath("/admin", "layout");
  revalidatePath("/profile");
}
