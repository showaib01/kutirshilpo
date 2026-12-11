// Warns (never fails) when DATABASE_URL is not set up for the Supabase transaction pooler.
const fs = require("fs");
if (!process.env.DATABASE_URL && fs.existsSync(".env")) for (const l of fs.readFileSync(".env", "utf8").split(/\r?\n/)) { const m = l.match(/^\s*(DATABASE_URL|DIRECT_URL)\s*=\s*"?([^"]*)"?/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; }
const raw = process.env.DATABASE_URL;
if (!raw) { console.log("[check-db] DATABASE_URL not set here; skipping."); process.exit(0); }
const warn = (m) => console.warn("[check-db] WARNING: " + m);
try {
  const u = new URL(raw);
  if (u.port !== "6543" && !u.hostname.includes("pooler")) warn("DATABASE_URL is not the transaction pooler (use port 6543 on *.pooler.supabase.com).");
  if (u.searchParams.get("pgbouncer") !== "true") warn("add ?pgbouncer=true (lib/prisma.ts adds it at runtime, but set it explicitly).");
  if (u.searchParams.get("connection_limit") !== "1") warn("add &connection_limit=1 (one connection per serverless instance).");
} catch { warn("DATABASE_URL is not a valid URL."); }
if (!process.env.DIRECT_URL) warn("DIRECT_URL is missing; prisma db push / migrate need the direct (port 5432) connection.");
