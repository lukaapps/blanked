import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Uses up the one-time link, confirms the account and logs the person in.
export async function POST(request: Request) {
  const token = (await request.formData()).get("token");
  let confirmed = false;

  if (typeof token === "string" && token) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: "email",
    });
    if (error) console.error("Confirmation failed:", error.message);
    confirmed = !error;
  }

  return NextResponse.redirect(
    new URL(confirmed ? "/profile" : "/login?error=confirm", request.url),
    303
  );
}
