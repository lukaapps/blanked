"use server";

import { sendContactMessage } from "@/lib/email";

const limits = { name: 100, email: 200, phone: 40, subject: 150, message: 5000 };

export type ContactMessage = Record<keyof typeof limits | "website", string>;

export async function sendMessage(input: ContactMessage): Promise<{ ok: boolean }> {
  // People never see the "website" box, so anything filling it in is a bot.
  if (input?.website) return { ok: true };

  const field = (key: keyof typeof limits) => {
    const value = input?.[key];
    const text = typeof value === "string" ? value.trim().slice(0, limits[key]) : "";
    return key === "message" ? text : text.replace(/\s+/g, " ");
  };
  const message = {
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
    subject: field("subject"),
    message: field("message"),
  };
  if (
    !message.name ||
    !message.subject ||
    !message.message ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(message.email)
  )
    return { ok: false };

  try {
    await sendContactMessage(message);
    return { ok: true };
  } catch (error) {
    console.error("Contact message failed to send:", error);
    return { ok: false };
  }
}
