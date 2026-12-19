// The address used for links in emails. On the live site it is fixed, so a
// wrong or missing setting can never send people somewhere else.
export const siteUrl =
  process.env.VERCEL_ENV === "production"
    ? "https://www.blanked.melbourne"
    : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

// Only allows redirects to pages on this site.
export function safePath(path: string | null | undefined, fallback: string) {
  return path && /^\/(?![/\\])/.test(path) ? path : fallback;
}
