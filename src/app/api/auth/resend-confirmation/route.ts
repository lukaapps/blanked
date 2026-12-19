import { createClient } from "@supabase/supabase-js";
import { emailConfirmationLink } from "@/lib/confirmation";
import { visitorIp, withinLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.email || typeof body.email !== "string") {
      return Response.json({ error: "Enter your email first." }, { status: 400 });
    }
    const email = body.email.trim().toLowerCase();

    if (
      !(await withinLimit("confirm-ip", visitorIp(req.headers))) ||
      !(await withinLimit("confirm-email", email))
    ) {
      return Response.json(
        { error: "Too many requests. Please try again in an hour." },
        { status: 429 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, name")
      .eq("email", email)
      .maybeSingle();
    if (error) throw new Error(error.message);

    // Same answer whether or not the account exists or is already confirmed.
    if (profile) {
      const { data, error: userError } =
        await supabase.auth.admin.getUserById(profile.id);
      if (userError) throw userError;
      if (!data.user.email_confirmed_at)
        await emailConfirmationLink(supabase, email, profile.name);
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Resend confirmation error:", error);
    return Response.json(
      { error: "That didn't send. Please try again." },
      { status: 500 }
    );
  }
}
