import {currentUser} from "@/lib/guard";
import {prisma} from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import Checkout from "./form";
export default async function Page() {
  const s = await getSettings();
  const actor=await currentUser();
  const defaults=actor?await prisma.user.findUnique({where:{id:actor.id},select:{name:true,phone:true,defaultAddress:true,defaultZone:true}}):null;
  return (
    <main>
      <h1>Checkout</h1>
      <Checkout defaults={defaults}
        s={{
          feeIn: Number(s.feeIn),
          feeOut: Number(s.feeOut),
          freeFrom: Number(s.freeFrom),
          bkash: s.bkash,
          nagad: s.nagad,
          bkashType: s.bkashType,
          nagadType: s.nagadType,
          payIn: s.payIn,
          payOut: s.payOut,
        }}
      />
    </main>
  );
}
