import { createClient } from "@supabase/supabase-js";
import { sendPasswordResetEmail } from "@/lib/email";
import { visitorIp, withinLimit } from "@/lib/rate-limit";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body.email || typeof body.email !== "string") {
      return Response.json({ error: "Missing email" }, { status: 400 });
    }
    const email = body.email.trim().toLowerCase();

    if (
      !(await withinLimit("reset-ip", visitorIp(req.headers))) ||
      !(await withinLimit("reset-email", email))
    ) {
      return Response.json(
        { error: "Too many reset requests. Please try again in an hour." },
        { status: 429 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Only email people who have an account, without revealing who does.
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("name")
      .eq("email", email)
      .maybeSingle();
    if (profileError) throw new Error(profileError.message);
    if (!profile) {
      return Response.json({ ok: true, message: "If that email exists, you'll receive a reset link" });
    }

    // Generate reset token
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour expiry

    // Store hashed token in database (token sent to user in plaintext)
    const { error: tokenError } = await supabase
      .from("password_reset_tokens")
      .insert({
        email,
        token: tokenHash,
        expires_at: expiresAt.toISOString(),
      });

    if (tokenError) {
      console.error("Token storage error:", tokenError);
      return Response.json({ ok: true, message: "If that email exists, you'll receive a reset link" });
    }

    // Create reset link
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://blanked.melbourne";
    const resetLink = `${siteUrl}/auth/reset-password?token=${token}`;

    // Send via Resend from jamie@blanked.melbourne
    await sendPasswordResetEmail(email, profile.name, resetLink);

    return Response.json({ ok: true, message: "If that email exists, you'll receive a reset link" });
  } catch (error) {
    console.error("Password reset error:", error);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}
