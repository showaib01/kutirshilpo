import assert from "node:assert/strict";
import { prisma } from "../lib/prisma";
import { cart, checkout, profile, signup } from "../lib/validators";
import { submit } from "../lib/store";
import { safeImage } from "../lib/images";
async function run() {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Use a disposable *_test database.");
  const item = await prisma.product.findUniqueOrThrow({
    where: { slug: "jute-basket" },
  });
  const testPhone = (offset: number) =>
    `017${String((Date.now() + offset) % 100000000).padStart(8, "0")}`;
  const base = {
    name: "Test buyer",
    phone: testPhone(0),
    address: "Test address",
    area: "out",
    payment: "bKash",
    trxId: "TEST123456",
    items: [{ id: item.id, qty: 1 }],
    note: "",
    voucher: "",
  };
  for (const qty of [0, -1, 1.5, NaN, 51])
    assert.equal(cart.safeParse([{ id: item.id, qty }]).success, false);
  assert.equal(
    cart.safeParse([
      { id: item.id, qty: 30 },
      { id: item.id, qty: 21 },
    ]).success,
    false,
  );
  assert.equal(checkout.safeParse({ ...base, totalAmount: 0 }).success, false);
  assert.equal(
    signup.safeParse({
      name: "Test",
      phone: process.env.ADMIN_PHONE ?? testPhone(3),
      email: "",
      password: process.env.ADMIN_PASSWORD,
      role: "ADMIN",
    }).success,
    false,
  );
  assert.equal(
    profile.safeParse({
      name: "Test",
      email: "",
      defaultAddress: "",
      defaultZone: "INSIDE_DHAKA",
      role: "ADMIN",
    }).success,
    false,
  );
  assert(safeImage("https://i.postimg.cc/example.jpg"));
  assert(!safeImage("https://postimg.cc.example.invalid/image.png"));
  assert(!safeImage("http://postimg.cc/image.png"));
  const tag = Date.now().toString(36).toUpperCase();
  const v = await prisma.voucher.create({
    data: {
      code: "QA" + tag,
      discountType: "FIXED_BDT",
      discountValue: 50,
      usageLimit: 2,
    },
  });
  const input = checkout.parse({ ...base, voucher: v.code });
  const stock = await prisma.product.update({
    where: { id: item.id },
    data: { stock: 10 },
  });
  const same = await Promise.allSettled([
    submit(input, null),
    submit(input, null),
  ]);
  assert.equal(same.filter((x) => x.status === "fulfilled").length, 1);
  await assert.rejects(submit(input, null));
  const more = await Promise.allSettled(
    [1, 2].map((offset) =>
      submit({ ...input, phone: testPhone(offset) }, null),
    ),
  );
  assert.equal(more.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(
    (await prisma.voucher.findUniqueOrThrow({ where: { id: v.id } })).usedCount,
    2,
  );
  assert.equal(
    await prisma.voucherRedemption.count({ where: { voucherId: v.id } }),
    2,
  );
  assert.equal(
    (await prisma.product.findUniqueOrThrow({ where: { id: item.id } })).stock,
    stock.stock - 2,
  );
  const orders = await prisma.order.findMany({
    where: { voucherCode: v.code },
  });
  for (const o of orders) {
    assert.equal(o.paymentStatus, "PENDING_VERIFICATION");
    assert.equal(o.totalAmount, item.salePrice + 130 - 50);
  }
  console.log(
    "PASS quantity bounds, strict fields, image allowlist, mobile payment, voucher concurrency and rollback",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
