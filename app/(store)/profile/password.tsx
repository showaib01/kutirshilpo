"use client";
import { useState } from "react";
import { changePassword } from "@/app/account-actions";
export default function PasswordForm() {
  const [next, setNext] = useState("");
  return <form action={changePassword}>
    <label>Current Password<input type="password" name="current" required autoComplete="current-password" /></label>
    <label>New Password (6 or more)<input type="password" name="password" minLength={6} required value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></label>
    <label>Confirm Password<input type="password" required pattern={next.replace(/[.*+?^${}()|[\]\\\/-]/g, (c) => "\\" + c)} title="Passwords must match" autoComplete="new-password" /></label>
    <button>Change Password</button>
  </form>;
}
