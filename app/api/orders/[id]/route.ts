import { currentUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const u = await currentUser();
  if (!u) return new Response(null, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647)
    return new Response(null, { status: 404 });
  const order = await prisma.order.findFirst({
    where: { id, ...(u.role === "ADMIN" ? {} : { userId: u.id }) },
    select: {
      orderNumber: true,
      customerName: true,
      shippingAddress: true,
      createdAt: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      courierTrackingId: true,
      subtotal: true,
      shippingFee: true,
      discountAmount: true,
      voucherCode: true,
      totalAmount: true,
      items: true,
    },
  });
  return Response.json(order, {
    status: order ? 200 : 404,
    headers: { "Cache-Control": "private, no-store" },
  });
}
