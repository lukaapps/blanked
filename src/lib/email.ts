import { Resend, type CreateEmailOptions } from "resend";
import { contactEmail } from "@/lib/contact";
import { siteUrl } from "@/lib/site-url";

// Anything a visitor typed must go through this before it is put in an email.
function escapeHtml(value: string) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Names go into emails to addresses we haven't confirmed, so a "name" that is
// really a web address or a whole message is swapped for a neutral greeting.
function greetingName(name: string) {
  const clean = String(name ?? "").replace(/\s+/g, " ").trim();
  const suspicious =
    clean.length > 60 || /[/\\@<>]|:\/|www\.|[^\s.]\.[^\s.]{2,}/i.test(clean);
  return !clean || suspicious ? "there" : escapeHtml(clean);
}

// Created on use, so pages still load where no key is set (e.g. localhost).
const resend = () => new Resend(process.env.RESEND_API_KEY);

// Resend reports failures in its result instead of throwing, so check for them.
async function send(email: CreateEmailOptions) {
  const { error } = await resend().emails.send(email);
  if (error) throw new Error(error.message);
}

export async function sendContactMessage(message: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}) {
  await send({
    from: "Blanked <jamie@blanked.melbourne>",
    to: contactEmail,
    replyTo: message.email,
    subject: message.subject,
    // Plain text, so nothing a visitor types can be treated as HTML.
    text: [
      `Name: ${message.name}`,
      `Email: ${message.email}`,
      message.phone && `Phone: ${message.phone}`,
      `\n${message.message}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
}

export async function sendConfirmationEmail(
  email: string,
  name: string,
  confirmationLink: string
) {
  await send({
    from: "jamie@blanked.melbourne",
    to: email,
    subject: "Confirm your Blanked account",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
        <h2 style="color: #442220;">Hi ${greetingName(name)}, welcome to Blanked!</h2>
        <p>Click the button below to confirm your email address and activate your account. The link works once and expires soon, so use it while it's fresh.</p>
        <a href="${escapeHtml(confirmationLink)}" style="display: inline-block; background: #442220; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; margin: 20px 0;">
          Confirm Email
        </a>
        <p style="color: #999; font-size: 12px;">Or copy this link: <code>${escapeHtml(confirmationLink)}</code></p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">© 2026 Blanked. Melbourne's marketplace for short-term hospitality space.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(
  email: string,
  name: string,
  resetLink: string
) {
  // Use the reset link directly - callback will redirect to reset-password
  const resetPageUrl = resetLink;

  await send({
    from: "jamie@blanked.melbourne",
    to: email,
    subject: "Reset your Blanked password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
        <h2 style="color: #442220;">Reset your password</h2>
        <p>Hi ${greetingName(name)},</p>
        <p>We received a request to reset your Blanked password. Click the button below to set a new password.</p>
        <a href="${escapeHtml(resetPageUrl)}" style="display: inline-block; background: #442220; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; margin: 20px 0;">
          Reset Password
        </a>
        <p style="color: #999; font-size: 12px;">Or copy this link: <code>${escapeHtml(resetPageUrl)}</code></p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">If you didn't request this, you can ignore this email.</p>
        <p style="color: #999; font-size: 12px;">© 2026 Blanked. Melbourne's marketplace for short-term hospitality space.</p>
      </div>
    `,
  });
}

export async function sendAdminNotification(
  name: string,
  email: string,
  accountType: "chef" | "landlord" | "customer",
  businessName?: string | null,
  phone?: string | null,
  address?: string | null
) {
  const typeLabel = accountType === "chef" ? "Talent/Brand" : accountType === "landlord" ? "Landlord" : "Customer";

  await send({
    from: "jamie@blanked.melbourne",
    to: contactEmail,
    subject: `🎉 New Signup: ${String(name).replace(/\s+/g, " ").slice(0, 100)} (${typeLabel})`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #442220;">New Account Created</h2>

        <div style="background: #f5f5f5; padding: 20px; border-radius: 4px; margin: 20px 0;">
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Type:</strong> ${typeLabel}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          ${businessName ? `<p><strong>Business Name:</strong> ${escapeHtml(businessName)}</p>` : ""}
          ${phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ""}
          ${address ? `<p><strong>Address:</strong> ${escapeHtml(address)}</p>` : ""}
        </div>

        <p style="color: #666; font-size: 12px;">
          <a href="${siteUrl}/admin/users" style="color: #442220;">View in admin dashboard</a>
        </p>

        <p style="color: #999; font-size: 12px; margin-top: 30px;">© 2026 Blanked</p>
      </div>
    `,
  });
}
