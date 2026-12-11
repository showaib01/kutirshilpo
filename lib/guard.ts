import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { readToken } from "./auth";
import { prisma } from "./prisma";
export const currentUser = cache(async function currentUser() {
  const s = await readToken((await cookies()).get("session")?.value);
  if (!s) return null;
  const u = await prisma.user.findUnique({
    where: { id: s.userId },
    select: { id: true, role: true, sessionVersion: true, phone: true },
  });
  return u && u.sessionVersion === s.version && u.role === s.role ? u : null;
});
export async function requireAdmin() {
  if ((await currentUser())?.role !== "ADMIN") forbidden();
}
export async function requireUser() {
  return (await currentUser()) ?? redirect("/login");
}
