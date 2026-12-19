import type { SupabaseClient } from "@supabase/supabase-js";
import { sendConfirmationEmail } from "@/lib/email";
import { siteUrl } from "@/lib/site-url";

// Emails a one-time link that confirms an existing account. Supabase creates
// the link but doesn't send anything itself. Needs the service role client.
export async function emailConfirmationLink(
  supabase: SupabaseClient,
  email: string,
  name: string
) {
  const { data, error } = await supabase.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  if (error) throw error;
  const link = `${siteUrl}/auth/confirm?token=${data.properties.hashed_token}`;
  await sendConfirmationEmail(email, name, link);
}
