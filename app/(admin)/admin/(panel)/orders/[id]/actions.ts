"use server";
import { after } from "next/server";
import { sendOrderEmail } from "@/lib/mailer";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, STATUS } from "@/lib/db";
import { requireAdmin } from "@/lib/guard";
export async function saveDiscount(f: FormData) {
  await requireAdmin();
  const id = z.coerce.number().int().positive().parse(f.get("id"));
  const kind = z.enum(["FIXED", "PERCENT"]).parse(f.get("kind"));
  const value = z.coerce.number().int().min(0).max(kind === "PERCENT" ? 100 : 10000000).parse(f.get("value"));
  const reason = z.string().trim().max(120).parse(f.get("reason"));
  await db.$transaction(async (tx) => {
    const o = await tx.order.findUniqueOrThrow({ where: { id } });
    if (o.status === "CANCELLED") return;
    const voucher = o.discountAmount - o.adminDiscount;
    const wanted = kind === "PERCENT" ? Math.floor((o.subtotal * value) / 100) : value;
    const adminDiscount = Math.max(0, Math.min(wanted, o.subtotal + o.shippingFee - voucher));
    const discountAmount = voucher + adminDiscount;
    await tx.order.update({ where: { id }, data: { adminDiscount, adminDiscountReason: adminDiscount ? reason || null : null, discountAmount, totalAmount: Math.max(0, o.subtotal + o.shippingFee - discountAmount) } });
  }, { isolationLevel: "Serializable" });
  revalidatePath("/admin", "layout");
  revalidatePath("/profile");
  redirect(`/admin/orders/${id}?saved=1`);
}
export async function saveOrder(f: FormData) {
  await requireAdmin();
  const id = z.coerce.number().int().positive().parse(f.get("id"));
  const adminNote = z.string().trim().max(1000).parse(f.get("adminNote")) || null;
  const current = await db.order.findUniqueOrThrow({ where: { id }, select: { status: true } });
  if (current.status === "CANCELLED") await db.order.update({ where: { id }, data: { adminNote } });
  else {
    const data = {
      adminNote,
      status: z.enum(STATUS).parse(f.get("status")),
      paymentStatus: z.enum(["UNPAID", "PAID", "PENDING_VERIFICATION", "FAILED"]).parse(f.get("paymentStatus")),
      courierTrackingId: z.string().trim().max(120).parse(f.get("tracking")),
    };
    await db.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({ where: { id, status: { not: "CANCELLED" } }, data });
      if (changed.count && data.status === "CANCELLED")
        for (const line of await tx.orderItem.findMany({ where: { orderId: id }, orderBy: { productId: "asc" } }))
          await tx.product.update({ where: { id: line.productId }, data: { stock: { increment: line.quantity } } });
    });
    if (data.status !== current.status) after(() => sendOrderEmail({ id }));
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/profile");
  redirect(`/admin/orders/${id}?saved=1`);
}
