import { z } from "zod";
export const phone = z
  .string()
  .max(32)
  .transform((v) =>
    v
      .trim()
      .replace(/[ ()-]/g, "")
      .replace(/^\+?880/, "0"),
  )
  .pipe(z.string().regex(/^01[3-9]\d{8}$/));
export const password = z
  .string()
  .min(6)
  .refine((v) => Buffer.byteLength(v) <= 72);
export const name = z.string().trim().min(1).max(120);
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(254)
  .or(z.literal(""))
  .transform((v) => v || null);
export const signup = z.object({ name, phone, email, password }).strict();
export const profile = z
  .object({
    name,
    email,
    defaultAddress: z.string().trim().max(600),
    defaultZone: z.enum(["INSIDE_DHAKA", "OUTSIDE_DHAKA"]),
  })
  .strict();
export const cart = z
  .array(
    z
      .object({
        id: z.number().int().positive(),
        qty: z.number().int().min(1).max(50),
        variant: z.string().max(100).optional(),
      })
      .strict(),
  )
  .min(1)
  .max(100)
  .refine((lines) => {
    const totals = new Map<number, number>();
    for (const l of lines) totals.set(l.id, (totals.get(l.id) ?? 0) + l.qty);
    return [...totals.values()].every((n) => n <= 50);
  });
export const checkout = z
  .object({
    items: cart,
    name,
    phone,
    address: z.string().trim().min(1).max(600),
    area: z.enum(["in", "out"]),
    payment: z.enum(["COD", "bKash", "Nagad"]),
    trxId: z.string().trim().max(80).optional(),
    note: z.string().max(1000),
    voucher: z.string().trim().max(24).toUpperCase(),
  })
  .strict()
  .refine((v) => v.payment === "COD" || /^[a-z\d]{6,80}$/i.test(v.trxId ?? ""));
export function fields(f: FormData) {
  return Object.fromEntries(
    [...f.entries()].filter(([k]) => !k.startsWith("$ACTION_")),
  );
}
