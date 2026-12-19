import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();

    if (!token || !password) {
      return Response.json({ error: "Missing token or password" }, { status: 400 });
    }

    if (password.length < 8) {
      return Response.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Hash the incoming token to compare with stored hash
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // Look up the reset token
    const { data: resetTokenRecord, error: lookupError } = await supabase
      .from("password_reset_tokens")
      .select("email, expires_at")
      .eq("token", tokenHash)
      .single();

    if (lookupError || !resetTokenRecord) {
      return Response.json(
        { error: "Invalid reset token" },
        { status: 400 }
      );
    }

    // Check if token has expired
    if (new Date(resetTokenRecord.expires_at) < new Date()) {
      return Response.json(
        { error: "Reset token has expired" },
        { status: 400 }
      );
    }

    // Use the link up before changing anything, so it can only ever work once.
    // Any other outstanding links for this person stop working too.
    const { data: used, error: useError } = await supabase
      .from("password_reset_tokens")
      .delete()
      .eq("email", resetTokenRecord.email)
      .select("token");
    if (useError) throw new Error(useError.message);
    if (!used.some((row) => row.token === tokenHash)) {
      return Response.json({ error: "Invalid reset token" }, { status: 400 });
    }

    const { data: user, error: userError } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", resetTokenRecord.email.trim().toLowerCase())
      .maybeSingle();
    if (userError) throw new Error(userError.message);

    if (!user) {
      return Response.json(
        { error: "User not found" },
        { status: 400 }
      );
    }

    // The link was sent to their inbox, so using it confirms the email too
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      user.id,
      { password, email_confirm: true }
    );

    if (updateError) {
      return Response.json(
        { error: updateError.message || "Failed to update password" },
        { status: 400 }
      );
    }

    return Response.json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.error("Reset password error:", error);
    return Response.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}
