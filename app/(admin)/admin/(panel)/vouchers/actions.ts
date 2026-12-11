"use server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guard";
const done = () => revalidatePath("/admin/vouchers");
export async function saveVoucher(f: FormData) {
  await requireAdmin();
  const report = (message: string): never => redirect("/admin/vouchers?message="+encodeURIComponent(message));
  const number = (key: string) => Number(f.get(key) || 0);
  const id=number("id"), value=number("value"), cap=number("cap"), limit=number("limit"), minimum=number("minOrder");
  const code=String(f.get("code")??"").trim().toUpperCase();
  if(!/^[A-Z0-9_-]{3,24}$/.test(code)) return report("Use 3–24 letters, numbers, hyphens or underscores for the code.");
  const fixed=f.get("type")==="fixed";
  if(!Number.isFinite(value) || value<=0 || (!fixed && value>100)) return report("Enter a positive discount. Percentages must be 100 or less.");
  if(![cap,minimum,limit,id].every(n=>Number.isFinite(n)&&n>=0) || !Number.isInteger(limit) || !Number.isInteger(id)) return report("Check the minimum, cap and usage limit.");
  const date=String(f.get("expires")??"");
  const expiresAt=date?new Date(date+"T23:59:59.999+06:00"):null;
  if(expiresAt && !Number.isFinite(expiresAt.getTime())) return report("Choose a valid expiry date.");
  const data={code,discountType:fixed?"FIXED_BDT" as const:"PERCENTAGE" as const,discountValue:value,maxDiscount:cap||null,minOrderAmount:minimum,usageLimit:limit||null,expiresAt,isActive:f.has("active")};
  try {
    if(id) await db.voucher.update({where:{id},data});
    else await db.voucher.create({data});
  } catch(e) {
    if(e instanceof Prisma.PrismaClientKnownRequestError && e.code==="P2002") return report("This code already exists. Edit the existing voucher.");
    throw e;
  }
  done();
  return report(code+(id?" updated.":" created."));
}
export async function toggleVoucher(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id")),
    v = await db.voucher.findUniqueOrThrow({ where: { id } });
  await db.voucher.update({ where: { id }, data: { isActive: !v.isActive } });
  done();
}
export async function deleteVoucher(f: FormData) {
  await requireAdmin();
  await db.voucher.update({
    where: { id: Number(f.get("id")) },
    data: { isActive: false },
  });
  done();
}
