import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@prisma/client";
function key() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("Configure JWT_SECRET");
  return new TextEncoder().encode(secret);
}
export function issue(user: {
  id: string;
  role: Role;
  sessionVersion: number;
}) {
  return new SignJWT({
    userId: user.id,
    role: user.role,
    version: user.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("kutirshilpo")
    .setAudience("store")
    .setExpirationTime("8h")
    .sign(key());
}
export async function readToken(token?: string) {
  if (!token) return null;
  try {
    const { payload: p } = await jwtVerify(token, key(), {
      algorithms: ["HS256"],
      issuer: "kutirshilpo",
      audience: "store",
      requiredClaims: ["exp"],
    });
    if (
      typeof p.userId !== "string" ||
      (p.role !== "ADMIN" && p.role !== "USER") ||
      typeof p.version !== "number"
    )
      return null;
    return { userId: p.userId, role: p.role, version: p.version };
  } catch {
    return null;
  }
}
