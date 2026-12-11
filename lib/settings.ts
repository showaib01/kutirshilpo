import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
const load = async () => {
  const s = await prisma.storeSettings.findUniqueOrThrow({
    where: { id: "default" },
  });
  return {
    announceOn: s.announcementActive ? "1" : "0",
    announce: s.announcementText,
    announceBg: s.announceBg,
    announceFg: s.announceFg,
    feeIn: String(s.insideDhakaFee),
    feeOut: String(s.outsideDhakaFee),
    freeFrom: String(s.freeDeliveryThreshold),
    heroTitle: s.heroTitle,
    heroSub: s.heroSubtitle,
    heroBtn: s.heroCtaText,
    heroImg: s.heroImageUrl,
    bkash: s.bkashNumber,
    nagad: s.nagadNumber,
    bkashType: s.bkashType,
    nagadType: s.nagadType,
    payIn: s.insideDhakaPayments as string[],
    payOut: s.outsideDhakaPayments as string[],
    contactPhone: s.contactPhone,
    contactEmail: s.contactEmail,
  };
};
// Cached across invocations (Next data cache). Busted by revalidateTag("settings") in the CMS action.
export const getSettings = unstable_cache(load, ["store-settings"], { tags: ["settings"], revalidate: 300 });
