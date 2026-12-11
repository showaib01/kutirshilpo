import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
const rows: [string, string, string, number, number, number][] = [
  ["nakshi-kantha", "Nakshi Kantha throw", "Nakshi Kantha", 4200, 3150, 8],
  ["terracotta-jug", "Terracotta water jug", "Terracotta", 950, 760, 14],
  ["jute-basket", "Jute storage basket", "Jute", 850, 680, 3],
  ["bamboo-lamp", "Bamboo pendant lamp", "Bamboo", 1800, 1500, 6],
  ["tangail-saree", "Tangail handloom saree", "Handloom", 3800, 3200, 10],
  ["brass-bowl", "Brass serving bowl", "Brassware", 2200, 1870, 5],
];
async function main() {
  await db.storeSettings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {},
  });
  for (const [slug, name, label, regularPrice, salePrice, stock] of rows) {
    const category = await db.category.upsert({
      where: { slug: label.toLowerCase().replace(/ /g, "-") },
      update: {},
      create: { slug: label.toLowerCase().replace(/ /g, "-"), name: label },
    });
    await db.product.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name,
        categoryId: category.id,
        regularPrice,
        salePrice,
        stock,
        sku: slug.toUpperCase(),
        images: ["/art/" + slug + ".svg"],
      },
    });
  }
  const { ADMIN_PHONE: phone, ADMIN_PASSWORD: password } = process.env;
  if (phone || password) {
    if (
      !phone ||
      !/^01[3-9]\d{8}$/.test(phone) ||
      !password ||
      password.length < 6 ||
      Buffer.byteLength(password) > 72
    )
      throw Error("Invalid bootstrap credentials");
    const existing = await db.user.findUnique({ where: { phone } });
    if (existing && existing.role !== "ADMIN")
      throw Error("Bootstrap phone already belongs to a customer");
    if (!existing)
      await db.user.create({
        data: {
          phone,
          name: "Store administrator",
          role: "ADMIN",
          userCode: "KS-ADMIN",
          passwordHash: await bcrypt.hash(password, 12),
        },
      });
  }
}
main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
