"use server";
import { requireAdmin } from "@/lib/guard";
import { safeImage } from "@/lib/images";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { revalidatePath, revalidateTag } from "next/cache";
export async function saveCms(_: string, f: FormData) {
  await requireAdmin();
  const methods = z.array(z.enum(["COD", "BKASH", "NAGAD"])).min(1);
  const payIn = methods.safeParse(f.getAll("payIn")), payOut = methods.safeParse(f.getAll("payOut"));
  if (!payIn.success || !payOut.success) return "Not saved: each zone needs at least one payment method.";
  const type = z.enum(["Personal", "Merchant", "Agent"]);
  const s = (k: string) => z.string().trim().max(1000).parse(f.get(k));
  const n = (k: string) =>
    z.coerce.number().int().nonnegative().max(10000000).parse(f.get(k));
  const color = z.string().regex(/^#[a-f\d]{6}$/i);
  const heroImageUrl = s("heroImg");
  if (heroImageUrl && !safeImage(heroImageUrl))
    return "Not saved: use a Postimages direct link for the banner.";
  if (![f.get("announceBg"), f.get("announceFg")].every((c) => color.safeParse(c).success)) return "Not saved: colours must look like #1B4332.";
  await prisma.storeSettings.update({
    where: { id: "default" },
    data: {
      announcementActive: f.has("announceOn"),
      announcementText: s("announce"),
      announceBg: color.parse(s("announceBg")),
      announceFg: color.parse(s("announceFg")),
      heroTitle: s("heroTitle"),
      heroSubtitle: s("heroSub"),
      heroCtaText: s("heroBtn"),
      heroImageUrl,
      insideDhakaFee: n("feeIn"),
      outsideDhakaFee: n("feeOut"),
      freeDeliveryThreshold: n("freeFrom"),
      bkashNumber: s("bkash"),
      nagadNumber: s("nagad"),
      bkashType: type.parse(f.get("bkashType")),
      nagadType: type.parse(f.get("nagadType")),
      insideDhakaPayments: payIn.data,
      outsideDhakaPayments: payOut.data,
    },
  });
  revalidatePath("/", "layout");
  revalidateTag("settings");
  return "Changes saved.";
}
