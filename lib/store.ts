import { Prisma, PaymentMethod } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "./prisma";
import { checkout, cart } from "./validators";
import { images } from "./images";
import { userCode } from "./codes";
import { guestDigest, guestLifetime } from "./guest-browser";
export class CheckoutError extends Error {}
export async function priceLines(
  tx: Prisma.TransactionClient,
  items: z.infer<typeof cart>,
  reserve: boolean,
) {
  const lines = [];
  const found = await tx.product.findMany({ where: { id: { in: items.map((i) => i.id) }, isActive: true, category: { isVisible: true } } });
  const byId = new Map(found.map((p) => [p.id, p]));
  for (const item of [...items].sort((a, b) => a.id - b.id)) {
    const product = byId.get(item.id);
    if (!product || product.stock < item.qty)
      throw new CheckoutError("An item is unavailable in this quantity.");
    const variants = z
      .array(
        z.object({ label: z.string(), price: z.number().int().positive() }),
      )
      .parse(product.variants);
    const variant = variants.find((v) => v.label === item.variant);
    if ((variants.length || item.variant) && !variant)
      throw new CheckoutError("Select an available variant.");
    const unitPrice = variant?.price ?? product.salePrice;
    if (reserve) {
      const r = await tx.product.updateMany({
        where: { id: product.id, isActive: true, stock: { gte: item.qty } },
        data: { stock: { decrement: item.qty } },
      });
      if (!r.count) throw new CheckoutError("Insufficient stock.");
    }
    lines.push({
      productId: product.id,
      productName: product.name,
      productImage: images(product.images)[0] ?? "",
      variantLabel: variant?.label,
      unitPrice,
      quantity: item.qty,
      lineTotal: item.qty * unitPrice,
    });
  }
  return lines;
}
export async function voucherQuote(
  tx: Prisma.TransactionClient,
  code: string,
  subtotal: number,
) {
  const v = await tx.voucher.findUnique({ where: { code } });
  if(!v?.isActive) throw new CheckoutError("Voucher code not found or paused.");
  if(v.expiresAt && v.expiresAt<=new Date()) throw new CheckoutError("This voucher has expired.");
  if(subtotal<v.minOrderAmount) throw new CheckoutError("Minimum item subtotal for this voucher: ৳"+v.minOrderAmount+".");
  if(v.usageLimit!==null && v.usedCount>=v.usageLimit) throw new CheckoutError("This voucher has reached its usage limit.");
  const value =
    v.discountType === "PERCENTAGE"
      ? (subtotal * v.discountValue) / 100
      : v.discountValue;
  return {
    v,
    discount: Math.floor(Math.min(value, v.maxDiscount ?? Infinity, subtotal)),
  };
}
export async function submit(
  input: z.infer<typeof checkout>,
  actor: { id: string; phone: string } | null,
) {
  return prisma.$transaction(
    async (tx) => {
      if (actor && actor.phone !== input.phone)
        throw new CheckoutError("Use your account mobile number.");
      const secret=randomBytes(32).toString("hex");
      const claimDigest=guestDigest(secret);
      const user = await tx.user.upsert({
        where: { phone: input.phone },
        create: { name: input.name, phone: input.phone, userCode: userCode(), claimDigest, claimExpiresAt:new Date(Date.now()+guestLifetime*1000) },
        update: {},
        select: { id: true, passwordHash: true, claimDigest:true },
      });
      if (user.passwordHash && actor?.id !== user.id)
        throw new CheckoutError("Please sign in to order with this number.");
      const items = await priceLines(tx, input.items, true);
      const subtotal = items.reduce((sum, l) => sum + l.lineTotal, 0);
      const s = await tx.storeSettings.findUniqueOrThrow({
        where: { id: "default" },
      });
      const shippingFee =
        subtotal >= s.freeDeliveryThreshold
          ? 0
          : input.area === "in"
            ? s.insideDhakaFee
            : s.outsideDhakaFee;
      const allowed = (input.area === "in" ? s.insideDhakaPayments : s.outsideDhakaPayments) as string[];
      if (!allowed.includes(input.payment.toUpperCase()))
        throw new CheckoutError("This payment method is not available for your delivery area.");
      const quote = input.voucher
        ? await voucherQuote(tx, input.voucher, subtotal)
        : null;
      const discountAmount = quote?.discount ?? 0;
      const order = await tx.order.create({
        data: {
          orderNumber: "KS-" + randomBytes(6).toString("hex").toUpperCase(),
          userId: user.id,
          customerName: input.name,
          customerPhone: input.phone,
          deliveryZone: input.area === "in" ? "INSIDE_DHAKA" : "OUTSIDE_DHAKA",
          shippingAddress: input.address,
          orderNote: input.note,
          paymentMethod:
            PaymentMethod[
              input.payment.toUpperCase() as keyof typeof PaymentMethod
            ],
          paymentStatus:
            input.payment === "COD" ? "UNPAID" : "PENDING_VERIFICATION",
          transactionId: input.payment === "COD" ? null : input.trxId,
          subtotal,
          shippingFee,
          discountAmount,
          totalAmount: subtotal + shippingFee - discountAmount,
          voucherCode: quote?.v.code,
          items: { create: items },
        },
      });
      if (quote) {
        const { v } = quote;
        const r = await tx.voucher.updateMany({
          where: {
            id: v.id,
            isActive: true,
            OR: [
              { usageLimit: null },
              { usedCount: { lt: tx.voucher.fields.usageLimit } },
            ],
          },
          data: { usedCount: { increment: 1 } },
        });
        if (!r.count) throw new CheckoutError("Voucher limit reached.");
        await tx.voucherRedemption.create({
          data: {
            voucherId: v.id,
            userId: user.id,
            customerPhone: input.phone,
            orderId: order.id,
          },
        });
      }
      return {number:order.orderNumber, guest:user.claimDigest===claimDigest ? {id:user.id,secret} : null};
    },
    { isolationLevel: "Serializable", maxWait: 10000, timeout: 15000 },
  );
}
