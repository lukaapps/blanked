"use client";

import { useState } from "react";
import { contactEmail } from "@/lib/contact";
import { sendMessage } from "./actions";

export function ContactForm({ subject = "" }: { subject?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "failed" | "too-many">("idle");
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
    subject,
    website: "",
  });

  const update = <K extends keyof typeof form>(key: K, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    const { ok, tooMany } = await sendMessage(form).catch(() => ({
      ok: false,
      tooMany: false,
    }));
    if (ok) setSubmitted(true);
    else setStatus(tooMany ? "too-many" : "failed");
  }

  if (submitted) {
    return (
      <div className="mt-10 bg-white p-8 text-center">
        <p className="text-xl font-medium">
          Thanks — we&rsquo;ve got your message.
        </p>
        <p className="mt-2 text-sm text-ink/50">
          We&rsquo;ll get back to you shortly.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-6">
      <Field label="Name">
        <input
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          placeholder="Your name"
          autoComplete="name"
          maxLength={100}
          className="input bg-white"
          required
        />
      </Field>
      <Field label="Email">
        <input
          type="email"
          value={form.email}
          onChange={(e) => update("email", e.target.value)}
          placeholder="you@email.com"
          autoComplete="email"
          maxLength={200}
          className="input bg-white"
          required
        />
      </Field>
      <Field label="Phone Number">
        <input
          type="tel"
          value={form.phone}
          onChange={(e) => update("phone", e.target.value)}
          placeholder="04XX XXX XXX"
          autoComplete="tel"
          maxLength={40}
          className="input bg-white"
        />
      </Field>
      <Field label="Subject">
        <input
          value={form.subject}
          onChange={(e) => update("subject", e.target.value)}
          placeholder="What's it about?"
          maxLength={150}
          className="input bg-white"
          required
        />
      </Field>
      <Field label="Message">
        <textarea
          value={form.message}
          onChange={(e) => update("message", e.target.value)}
          placeholder="How can we help?"
          rows={5}
          maxLength={5000}
          className="input bg-white"
          required
        />
      </Field>
      {/* Hidden from people; bots that fill in every box give themselves away */}
      <input
        value={form.website}
        onChange={(e) => update("website", e.target.value)}
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />
      {(status === "failed" || status === "too-many") && (
        <p role="alert" className="text-sm">
          {status === "too-many"
            ? "You’ve sent a few messages already. Please try again in 15 minutes, or email us at "
            : "That didn’t send. Please try again, or email us at "}
          <a href={`mailto:${contactEmail}`} className="underline hover:text-accent">
            {contactEmail}
          </a>
          .
        </p>
      )}
      <button
        type="submit"
        disabled={status === "sending"}
        className="disabled:opacity-50 bg-[#442220] py-5 text-sm font-semibold uppercase tracking-[0.25em] text-white transition-opacity hover:opacity-90"
      >
        {status === "sending" ? "Sending" : "Send"}
      </button>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-ink/40">{label}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}
