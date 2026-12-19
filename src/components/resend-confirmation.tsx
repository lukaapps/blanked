"use client";

import { useState } from "react";

// "Send it again" button for people whose confirmation email got lost or expired.
export function ResendConfirmation({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    if (!email) {
      setError("Enter your email below first, then press this again.");
      return;
    }
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/auth/resend-confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setState("sent");
    } catch (e) {
      setState("idle");
      setError(
        (e instanceof Error && e.message) || "That didn't send. Please try again."
      );
    }
  }

  if (state === "sent")
    return (
      <p role="status" className="text-sm text-ink/70">
        If that account still needs confirming, a new link is on its way. Check
        your spam folder too.
      </p>
    );

  return (
    <div>
      <button
        type="button"
        onClick={resend}
        disabled={state === "sending"}
        className="text-sm text-accent hover:underline disabled:opacity-40"
      >
        {state === "sending" ? "Sending…" : "Send the confirmation email again"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-ink/70">
          {error}
        </p>
      )}
    </div>
  );
}
