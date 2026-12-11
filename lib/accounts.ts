import { createHash } from "node:crypto";
import { headers, cookies } from "next/headers";
import { isIP } from "node:net";
import { prisma } from "./prisma";
import { issue } from "./auth";
import type { Role } from "@prisma/client";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export async function withinLimit(action: string) {
  const candidate = (await headers()).get("x-kutir-client-ip");
  const ip = candidate && isIP(candidate) ? candidate : "shared";
  const window = 900000,
    bucket = Math.floor(Date.now() / window);
  const key = digest(action + "|" + ip + "|" + bucket);
  await prisma.authWindow.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  const row = await prisma.authWindow.upsert({
    where: { key },
    create: { key, expiresAt: new Date((bucket + 1) * window) },
    update: { count: { increment: 1 } },
  });
  return row.count <= 25;
}
export async function startSession(u: {
  id: string;
  role: Role;
  sessionVersion: number;
}) {
  (await cookies()).set("session", await issue(u), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 28800,
  });
}
