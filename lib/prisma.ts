import "server-only";
import { PrismaClient } from "@prisma/client";

// One tiny pool per serverless instance; the Supabase transaction pooler (Supavisor) does the real pooling.
function pooledUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  const u = new URL(raw);
  if (!u.searchParams.has("connection_limit")) u.searchParams.set("connection_limit", process.env.PRISMA_CONNECTION_LIMIT ?? "1");
  if (!u.searchParams.has("pool_timeout")) u.searchParams.set("pool_timeout", "20");
  // Transaction-mode poolers (port 6543 / *.pooler.supabase.com) cannot use prepared statements.
  if ((u.port === "6543" || u.hostname.includes("pooler")) && !u.searchParams.has("pgbouncer")) u.searchParams.set("pgbouncer", "true");
  return u.toString();
}

const g = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = g.prisma ?? (g.prisma = new PrismaClient({ datasourceUrl: pooledUrl(), log: ["error"] }));
