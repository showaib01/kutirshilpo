import "server-only";
import { Prisma, PrismaClient } from "@prisma/client";

/**
 * Adds pooler-friendly parameters to DATABASE_URL WITHOUT re-serialising the URL
 * (new URL().toString() can re-encode the password). Only the query string is touched,
 * and a malformed URL is returned unchanged instead of throwing at import time.
 */
function pooledUrl(): string | undefined {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;
  try {
    const i = raw.indexOf("?");
    const base = i < 0 ? raw : raw.slice(0, i);
    const q = new URLSearchParams(i < 0 ? "" : raw.slice(i + 1));
    const port = base.match(/:(\d+)\/[^/]*$/)?.[1];
    const add = (k: string, v: string) => { if (!q.has(k)) q.set(k, v); };
    add("connection_limit", process.env.PRISMA_CONNECTION_LIMIT ?? "1"); // one connection per serverless instance
    add("pool_timeout", "20");
    add("connect_timeout", "15");
    if (port === "6543") add("pgbouncer", "true"); // transaction-mode pooler: no prepared statements
    return `${base}?${q.toString()}`;
  } catch {
    return raw;
  }
}

const building = process.env.NEXT_PHASE === "phase-production-build";
const g = globalThis as unknown as { prisma?: PrismaClient };

function create() {
  const client = new PrismaClient({ datasourceUrl: pooledUrl(), log: ["error"] });
  if (building) {
    // `next build` prerenders many pages in parallel workers: retry transient connect failures.
    client.$use(async (params, next) => {
      for (let attempt = 0; ; attempt++) {
        try { return await next(params); }
        catch (e) {
          const transient = e instanceof Prisma.PrismaClientInitializationError || (e as { code?: string })?.code === "P1001";
          if (!transient || attempt >= 3) throw e;
          await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        }
      }
    });
  }
  return client;
}

export const prisma = g.prisma ?? (g.prisma = create());
