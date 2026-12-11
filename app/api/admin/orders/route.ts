import { currentUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
export async function GET() {
  if ((await currentUser())?.role !== "ADMIN")
    return new Response(null, { status: 403 });
  return Response.json(
    await prisma.order.findMany({
      orderBy: { id: "desc" },
      take: 100,
      select: { orderNumber: true, status: true, totalAmount: true },
    }),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
