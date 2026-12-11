import Link from "next/link";
import { claim } from "@/app/account-actions";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const {error}=await searchParams;
  return (
    <main className="auth-card">
      <h1>Claim your customer profile</h1>
      <form className="card" action={claim}>
        <label>
          Order mobile number
          <input name="phone" type="tel" required />
        </label>
        <label>
          New password (6 or more characters)
          <input name="password" type="password" minLength={6} required />
        </label>
        {error && (
          <p role="alert">
            {error==="signin"?<>This account already has a password. <Link href="/login">Sign in</Link>.</>:error==="browser"?"Open this page in the browser used for your first guest order. If it is unavailable, contact the shop for account recovery.":"Check your details or try again later."}
          </p>
        )}
        <button>Claim your customer profile</button>
      </form>
      <nav>
        <Link href="/login">Sign in</Link> ·{" "}
        <Link href="/register">Register</Link> ·{" "}
        <Link href="/claim">Claim a guest profile</Link>
      </nav>
    </main>
  );
}
