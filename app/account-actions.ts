"use server";
import { userCode } from "@/lib/codes";
import {guestCookie,guestDigest} from "@/lib/guest-browser";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withinLimit, startSession } from "@/lib/accounts";
import { fields, phone, signup, password, profile } from "@/lib/validators";
import { requireUser } from "@/lib/guard";
const error = (path: string): never => redirect(path + "?error=1");
export async function login(f: FormData) {
  const data = z
    .object({
      identifier: z.string().trim().min(1).max(254),
      password: z.string().min(1).max(128),
    })
    .strict()
    .safeParse(fields(f));
  if (!(await withinLimit("login")) || !data.success) return error("/login");
  const { identifier, password: input } = data.data;
  const number = phone.safeParse(identifier);
  const where = number.success
    ? { phone: number.data }
    : identifier.includes("@")
      ? { email: identifier.toLowerCase() }
      : identifier.toUpperCase().startsWith("KS-")
        ? { userCode: identifier.toUpperCase() }
        : { id: identifier };
  const u = await prisma.user.findUnique({ where });
  const valid = await bcrypt.compare(
    input,
    u?.passwordHash ??
      "$2b$12$WwZsEfT..ZXiEmjWvCP4XuQL3vdnOb9dAz0ybz9O4ESsUbjdpcpaG",
  );
  if (!u || (u.lockedUntil && u.lockedUntil > new Date()))
    return error("/login");
  // Serialize counter changes using optimistic compare-and-swap.
  let state = u;
  while (true) {
    if (
      state.passwordHash !== u.passwordHash ||
      state.sessionVersion !== u.sessionVersion ||
      (state.lockedUntil && state.lockedUntil > new Date())
    )
      return error("/login");
    const failures = valid
      ? 0
      : (state.lockedUntil ? 0 : state.failedLoginAttempts) + 1;
    const changed = await prisma.user.updateMany({
      where: {
        id: u.id,
        sessionVersion: u.sessionVersion,
        passwordHash: u.passwordHash,
        failedLoginAttempts: state.failedLoginAttempts,
        lockedUntil: state.lockedUntil,
      },
      data: {
        failedLoginAttempts: failures,
        lockedUntil: failures >= 5 ? new Date(Date.now() + 900000) : null,
      },
    });
    if (changed.count) break;
    state = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  }
  if (!valid || !u.passwordHash) return error("/login");
  await startSession(u);
  redirect(u.role === "ADMIN" ? "/admin" : "/profile");
}
export async function register(f: FormData) {
  const data = signup.safeParse(fields(f));
  if (!(await withinLimit("register")) || !data.success)
    return error("/register");
  const { password: plain, ...account } = data.data;
  try {
    await prisma.user.create({
      data: {
        ...account,
        userCode: userCode(),
        passwordHash: await bcrypt.hash(plain, 12),
      },
    });
  } catch {
    return error("/register");
  }
  redirect("/login");
}
export async function claim(f: FormData) {
  const p = z.object({phone,password}).strict().safeParse(fields(f));
  if(!(await withinLimit("claim")) || !p.success) return error("/claim");
  const user=await prisma.user.findUnique({where:{phone:p.data.phone},select:{id:true,passwordHash:true,role:true,sessionVersion:true}});
  if(user?.passwordHash) redirect("/claim?error=signin");
  if(!user || user.role!=="USER") return error("/claim");
  const jar=await cookies();
  const key=guestCookie(user.id);
  const secret=jar.get(key)?.value;
  if(!secret) redirect("/claim?error=browser");
  const result=await prisma.user.updateMany({
    where:{id:user.id,role:"USER",passwordHash:null,claimDigest:guestDigest(secret),claimExpiresAt:{gt:new Date()}},
    data:{passwordHash:await bcrypt.hash(p.data.password,12),claimDigest:null,claimExpiresAt:null,failedLoginAttempts:0,lockedUntil:null}
  });
  if(!result.count) redirect("/claim?error=browser");
  await startSession(user);
  jar.delete(key);
  redirect("/profile");
}
export async function editProfile(f: FormData) {
  const u = await requireUser(),
    p = profile.safeParse(fields(f));
  if (!p.success) return error("/profile");
  try {
    await prisma.user.update({ where: { id: u.id }, data: p.data });
  } catch {
    return error("/profile");
  }
  revalidatePath("/profile");
}
export async function changePassword(f: FormData) {
  const u = await requireUser(),
    p = z
      .object({ current: z.string().max(128), password })
      .strict()
      .safeParse(fields(f));
  if (!(await withinLimit("password")) || !p.success) return error("/profile");
  const account = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  if (
    !account.passwordHash ||
    !(await bcrypt.compare(p.data.current, account.passwordHash))
  )
    return error("/profile");
  const r = await prisma.user.updateMany({
    where: { id: u.id, sessionVersion: u.sessionVersion },
    data: {
      passwordHash: await bcrypt.hash(p.data.password, 12),
      sessionVersion: { increment: 1 },
    },
  });
  if (!r.count) return error("/profile");
  await logout();
}
export async function logout() {
  (await cookies()).delete("session");
  redirect("/login");
}
