"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ResendConfirmation } from "@/components/resend-confirmation";
import { safePath } from "@/lib/site-url";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safePath(searchParams.get("next"), "/");
  const confirmError = searchParams.get("error") === "confirm";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured()) {
      setError("Login isn't connected yet in this environment.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (error) {
      setUnconfirmed(error.code === "email_not_confirmed");
      setError(
        error.code === "email_not_confirmed"
          ? null // explained in the box above the form
          : error.message
      );
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function handleForgotPassword() {
    if (!email) {
      setError("Enter your email above first, then click forgot password.");
      return;
    }
    setError(null);
    if (!isSupabaseConfigured()) {
      setError("Password reset isn't connected yet in this environment.");
      return;
    }
    try {
      const res = await fetch("/api/email/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send reset email");
        return;
      }
      setResetSent(true);
    } catch (err) {
      setError("Failed to send reset email");
    }
  }

  return (
    <div className="mx-auto max-w-md px-[27px] pb-24 pt-24">
      <h1 className="text-5xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
        Log in
      </h1>
      <p className="mt-3 text-sm font-semibold text-ink/40">
        Welcome back to Blanked
      </p>

      {(confirmError || unconfirmed) && (
        <div className="mt-6 bg-white p-4">
          <p className="mb-2 text-sm text-accent">
            {unconfirmed
              ? "Your email needs confirming before you can log in."
              : "That link has already been used or has expired. If you've just confirmed, your account is ready, so log in below. If not, enter your email and get a new link."}
          </p>
          <ResendConfirmation email={email} />
        </div>
      )}
      {resetSent && (
        <p className="mt-6 bg-white p-4 text-sm text-ink/70">
          Password reset email sent — check your inbox.
        </p>
      )}

      <form onSubmit={handleLogin} className="mt-10 flex flex-col gap-5 bg-white p-6 sm:p-8">
        <div>
          <label className="block text-sm font-semibold text-ink/40">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            className="input mt-2"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink/40">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input mt-2"
            placeholder="••••••••"
          />
        </div>

        {error && <p className="text-sm text-accent">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="bg-[#442220] py-4 text-sm font-semibold uppercase tracking-[0.25em] text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {loading ? "Logging in…" : "Log In"}
        </button>

        <button
          type="button"
          onClick={handleForgotPassword}
          className="text-left text-sm text-ink/50 transition-colors hover:text-accent"
        >
          Forgot password?
        </button>
      </form>

      <p className="mt-6 text-sm text-ink/60">
        New to Blanked?{" "}
        <Link href="/signup" className="text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
