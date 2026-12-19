import { createClient as createAdminClient } from "@supabase/supabase-js";
import { emailConfirmationLink } from "@/lib/confirmation";
import { sendAdminNotification } from "@/lib/email";
import { visitorIp, withinLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const {
      email,
      password,
      name,
      accountType,
      businessName,
      role,
      website,
      instagram,
      addressLine,
      addressSuburb,
      addressState,
      addressPostcode,
      howHeard,
    } = await req.json();

    if (!email || !password || !name || !accountType) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      name.length > 100 ||
      !["chef", "landlord", "customer"].includes(accountType)
    ) {
      return Response.json(
        { error: "Please check your details and try again." },
        { status: 400 }
      );
    }

    if (!(await withinLimit("signup-ip", visitorIp(req.headers)))) {
      return Response.json(
        { error: "Too many signups from here. Please try again in an hour." },
        { status: 429 }
      );
    }

    // Use Admin client with service role key for creating users without auto-email
    const supabase = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Use Admin API to create user without auto-sending email
    const { error: signupError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: false, // Don't auto-send Supabase email
      user_metadata: {
        name,
        account_type: accountType,
        how_heard: howHeard || null,
        ...(accountType !== "customer"
          ? {
              business_name: businessName || null,
              role: role || null,
              website: website || null,
              instagram: instagram || null,
              address_line: addressLine || null,
              address_suburb: addressSuburb || null,
              address_state: addressState || null,
              address_postcode: addressPostcode || null,
            }
          : {}),
      },
    });

    if (signupError) {
      const error =
        signupError.code === "email_exists"
          ? "There's already an account with that email. Try logging in."
          : signupError.message;
      return Response.json({ error }, { status: 400 });
    }

    // The account exists from here on, so a failed email doesn't fail the
    // signup. The person can ask for the confirmation to be sent again.
    const [confirmation, alert] = await Promise.allSettled([
      emailConfirmationLink(supabase, email.trim().toLowerCase(), name),
      sendAdminNotification(name, email, accountType as "chef" | "landlord" | "customer", businessName, null, addressLine),
    ]);
    if (confirmation.status === "rejected")
      console.error("Confirmation email failed:", confirmation.reason);
    if (alert.status === "rejected")
      console.error("Signup alert failed:", alert.reason);

    return Response.json({
      success: true,
      emailSent: confirmation.status === "fulfilled",
    });
  } catch (error) {
    console.error("Signup error:", error);
    return Response.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}
