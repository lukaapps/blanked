import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const MINUTE = 60;
const HOUR = 60 * MINUTE;

// How many sends are allowed, and over how many seconds.
const limits = {
  "contact-ip": [5, 15 * MINUTE],
  "signup-ip": [10, HOUR],
  "confirm-ip": [10, HOUR],
  "confirm-email": [3, HOUR],
  "reset-ip": [10, HOUR],
  "reset-email": [3, HOUR],
} as const;

// Used only if the database can't be reached. Each server keeps its own count,
// so this is a weaker limit, but better than none.
const memory = new Map<string, number[]>();

function checkMemory(key: string, max: number, seconds: number) {
  const now = Date.now();
  if (memory.size > 5000) memory.clear();
  const recent = (memory.get(key) ?? []).filter((t) => t > now - seconds * 1000);
  const allowed = recent.length < max;
  if (allowed) recent.push(now);
  memory.set(key, recent);
  return allowed;
}

// True if this attempt is within the limit. `who` is an IP address or email.
export async function withinLimit(name: keyof typeof limits, who: string) {
  const [max, seconds] = limits[name];
  const key = createHash("sha256").update(`${name}:${who}`).digest("hex");
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );
    const { data, error } = await supabase.rpc("check_rate_limit", {
      p_key: key,
      p_max: max,
      p_window_seconds: seconds,
    });
    if (error) throw new Error(error.message);
    return data === true;
  } catch (error) {
    console.error("Rate limit check fell back to memory:", error);
    return checkMemory(key, max, seconds);
  }
}

// Vercel sets these headers itself, so a visitor can't fake them there.
export function visitorIp(headers: Headers) {
  return (
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown"
  );
}
