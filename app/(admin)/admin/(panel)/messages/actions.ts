"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guard";
import { sendMail } from "@/lib/mailer";
export async function setMessageStatus(f: FormData) {
  await requireAdmin();
  await db.contactMessage.update({ where: { id: String(f.get("id")) }, data: { status: z.enum(["UNREAD", "IN_PROGRESS", "RESOLVED"]).parse(f.get("status")) } });
  revalidatePath("/admin", "layout");
}
export async function reply(f: FormData) {
  await requireAdmin();
  const text = z.string().trim().min(2).max(4000).parse(f.get("reply"));
  const m = await db.contactMessage.findUniqueOrThrow({ where: { id: String(f.get("id")) } });
  const sent = await sendMail(m.email, `Re: ${m.subject} (${m.ticketCode})`, text, process.env.CONTACT_RECEIVER_EMAIL);
  if (sent) await db.contactMessage.update({ where: { id: m.id }, data: { adminReply: text, repliedAt: new Date(), status: "RESOLVED" } });
  revalidatePath("/admin", "layout");
  redirect(`/admin/messages?sent=${sent ? 1 : 0}`);
}

// --- Coupon campaign (loyalty segmentation + bulk email) ---
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { segment, filterSchema } from "@/lib/segments";
import { sendCouponCampaignEmail } from "@/lib/mailer";
const blank = (v: unknown) => (v === "" || v == null ? undefined : v);
const sendSchema = z.object({
  userIds: z.array(z.string().min(1).max(40)).min(1).max(300),
  subject: z.string().trim().min(3).max(120),
  messageBody: z.string().trim().min(5).max(3000),
  filterSummary: z.string().max(300).default(""),
  coupon: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("existing"), voucherId: z.coerce.number().int().positive() }),
    z.object({ mode: z.literal("new"), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,24}$/, "Code: 3–24 letters, numbers, - or _."), discountType: z.enum(["PERCENTAGE", "FIXED_BDT"]), discountValue: z.coerce.number().positive().max(100000),
      maxDiscount: z.preprocess(blank, z.coerce.number().positive().optional()), minOrderAmount: z.coerce.number().min(0).default(0), usageLimit: z.preprocess(blank, z.coerce.number().int().positive().optional()), expiresAt: z.preprocess(blank, z.coerce.date().optional()) }),
  ]),
});
export async function searchRecipients(filters: unknown) {
  await requireAdmin();
  const p = filterSchema.safeParse(filters);
  if (!p.success) return { error: "Check the filter values." } as const;
  return { rows: await segment(p.data) } as const;
}
export async function sendCampaign(input: unknown) {
  await requireAdmin();
  const p = sendSchema.safeParse(input);
  if (!p.success) return { error: p.error.issues[0].message } as const;
  const d = p.data;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return { error: "SMTP is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS in .env." } as const;
  // Never trust client-sent addresses: re-load recipients by id from the database.
  const users = await prisma.user.findMany({ where: { id: { in: d.userIds }, role: "USER", email: { not: null } }, select: { name: true, email: true } });
  if (!users.length) return { error: "No valid recipients selected." } as const;
  let couponCode: string;
  if (d.coupon.mode === "existing") {
    const v = await prisma.voucher.findFirst({ where: { id: d.coupon.voucherId, isActive: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] } });
    if (!v) return { error: "That voucher is not active any more." } as const;
    couponCode = v.code;
  } else {
    const c = d.coupon;
    if (c.discountType === "PERCENTAGE" && c.discountValue > 100) return { error: "Percentage cannot exceed 100." } as const;
    try {
      await prisma.voucher.create({ data: { code: c.code, discountType: c.discountType, discountValue: c.discountValue, maxDiscount: c.maxDiscount ?? null, minOrderAmount: c.minOrderAmount, usageLimit: c.usageLimit ?? null, expiresAt: c.expiresAt ? new Date(c.expiresAt.getTime() + 86399000) : null, isActive: true } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "That code already exists. Pick it from the list instead." } as const;
      throw e;
    }
    couponCode = c.code;
  }
  let sentCount = 0, failedCount = 0;
  for (let i = 0; i < users.length; i += 5) {
    const r = await Promise.all(users.slice(i, i + 5).map((u) => sendCouponCampaignEmail({ to: u.email!, customerName: u.name, couponCode, subject: d.subject, messageBody: d.messageBody })));
    for (const ok of r) ok ? sentCount++ : failedCount++;
  }
  await prisma.campaignLog.create({ data: { subject: d.subject, couponCode, recipientCount: users.length, sentCount, failedCount, filterSummary: d.filterSummary } });
  revalidatePath("/admin/messages");
  return { sentCount, failedCount, couponCode } as const;
}
