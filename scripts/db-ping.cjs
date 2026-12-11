// Runs before `next build`: one `select 1` and a plain-English diagnosis. Never prints the password.
const { PrismaClient } = require("@prisma/client");
const raw = process.env.DATABASE_URL;
(async () => {
  if (!raw) return console.log("[db-ping] DATABASE_URL not set; skipping.");
  const m = raw.match(/^postgres(?:ql)?:\/\/([^:]+):.*@([^:/]+):(\d+)\//);
  console.log(`[db-ping] user=${m?.[1] ?? "?"} host=${m?.[2] ?? "?"} port=${m?.[3] ?? "?"}`);
  const url = raw + (raw.includes("?") ? "&" : "?") + (raw.includes("connect_timeout") ? "" : "connect_timeout=10");
  const db = new PrismaClient({ datasourceUrl: url });
  try {
    await db.$queryRaw`select 1`;
    console.log("[db-ping] OK: database reachable.");
  } catch (e) {
    const msg = String(e.message || e).split("\n").filter(Boolean).slice(-2).join(" ");
    console.warn("[db-ping] FAILED:", e.code || "", msg);
    if (e.code === "P1001") console.warn("[db-ping] Unreachable: check the Supabase project is not paused, Network Restrictions allow the build, and the host/port are copied from Connect > Transaction pooler.");
    if (e.code === "P1000" || /Tenant or user not found/i.test(msg)) console.warn("[db-ping] Rejected: wrong password, or wrong user/host prefix (user must be postgres.<project-ref>).");
    if (process.env.DB_PING_STRICT === "1") process.exit(1);
  } finally { await db.$disconnect().catch(() => {}); }
})();
