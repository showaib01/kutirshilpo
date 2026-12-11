import Link from "next/link";
import { login } from "@/app/account-actions";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="auth-card">
      <h1>Sign in</h1>
      <form className="card" action={login}>
        <label>
          Mobile number, email or user ID
          <input name="identifier" type="text" required />
        </label>
        <label>
          Password
          <input name="password" type="password" required />
        </label>
        {(await searchParams).error && (
          <p role="alert">
            Unable to continue. Check your details or try again later.
          </p>
        )}
        <button>Sign in</button>
      </form>
      <nav>
        <Link href="/login">Sign in</Link> ·{" "}
        <Link href="/register">Register</Link> ·{" "}
        <Link href="/claim">Claim a guest profile</Link>
      </nav>
    </main>
  );
}
