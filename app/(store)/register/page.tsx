import Link from "next/link";
import { register } from "@/app/account-actions";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="auth-card">
      <h1>Create an account</h1>
      <form className="card" action={register}>
        <label>
          Full name
          <input name="name" type="text" required />
        </label>
        <label>
          Mobile number
          <input name="phone" type="tel" required />
        </label>
        <label>
          Email (optional)
          <input name="email" type="email" />
        </label>
        <label>
          Password (6 or more characters)
          <input name="password" type="password" minLength={6} required />
        </label>
        {(await searchParams).error && (
          <p role="alert">
            Unable to continue. Check your details or try again later.
          </p>
        )}
        <button>Create an account</button>
      </form>
      <nav>
        <Link href="/login">Sign in</Link> ·{" "}
        <Link href="/register">Register</Link> ·{" "}
        <Link href="/claim">Claim a guest profile</Link>
      </nav>
    </main>
  );
}
