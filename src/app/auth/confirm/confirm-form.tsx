"use client";

import { useRef, useState } from "react";

// The link only works once, so a second press must not send it again.
export function ConfirmForm({ token }: { token: string }) {
  const sent = useRef(false);
  const [sending, setSending] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    if (sent.current) {
      e.preventDefault();
      return;
    }
    sent.current = true;
    setSending(true);
  }

  return (
    <form
      action="/auth/confirm/verify"
      method="post"
      onSubmit={handleSubmit}
      className="mt-10"
    >
      <input type="hidden" name="token" value={token} />
      <button
        type="submit"
        aria-disabled={sending}
        className="w-full bg-[#442220] py-4 text-sm font-semibold uppercase tracking-[0.25em] text-white transition-opacity hover:opacity-90 aria-disabled:opacity-40"
      >
        {sending ? "Confirming…" : "Confirm my account"}
      </button>
    </form>
  );
}
