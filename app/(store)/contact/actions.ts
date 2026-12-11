"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
const schema = z.object({
  name: z.string().trim().min(2).max(80).regex(/^[^<>\r\n]+$/),
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z.union([z.literal(""), z.string().regex(/^01[3-9]\d{8}$/)]),
  subject: z.enum(["Order Inquiry", "Custom Craft Request", "Delivery & Payment", "General Question"]),
  message: z.string().trim().min(5).max(2000),
});
export async function send(f: FormData) {
  const r = schema.safeParse(Object.fromEntries(f));
  if (!r.success) redirect("/contact?state=invalid");
  const since = { gt: new Date(Date.now() - 3600e3) };
  const [mine, total] = await Promise.all([db.contactMessage.count({ where: { email: r.data.email, createdAt: since } }), db.contactMessage.count({ where: { createdAt: since } })]);
  if (mine >= 3 || total >= 30) redirect("/contact?state=limit");
  const code = await db.$transaction(async (tx) => {
    const m = await tx.contactMessage.create({ data: { ...r.data, phone: r.data.phone || null, ticketCode: randomUUID() } });
    return (await tx.contactMessage.update({ where: { id: m.id }, data: { ticketCode: `MSG-${1000 + m.seq}` } })).ticketCode;
  });
  const d = r.data;
  await Promise.all([
    sendMail(process.env.CONTACT_RECEIVER_EMAIL, `${code}: ${d.subject}`, `From: ${d.name} <${d.email}> ${d.phone}\n\n${d.message}`, d.email),
    sendMail(d.email, `We received your message (${code})`, `Thank you for contacting Kutirshilpo. Your reference is ${code}.`),
  ]);
  redirect(`/contact?state=${code}`);
}
