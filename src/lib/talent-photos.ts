// Talent photos live in the public "talent-photos" storage bucket, one folder
// per person. The database stores just the path ("nicko/hero.jpg"); full URLs
// and site images ("/images/...") pass through untouched.
export function talentPhotoUrl(path: string | null | undefined): string {
  const value = path?.trim() ?? "";
  if (!value || value.startsWith("/") || /^https?:\/\//.test(value)) {
    return value;
  }
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
  const encoded = value.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/talent-photos/${encoded}`;
}
