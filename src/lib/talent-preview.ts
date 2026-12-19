import fs from "node:fs";
import path from "node:path";
import type { Chef } from "@/lib/types";

// Profiles written by `node scripts/talent.mjs preview`, shown on the local dev
// server only so they can be checked before they go to Supabase.
export function previewChefs(): Chef[] {
  const dir = path.join(process.cwd(), "public/talent-preview");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .map((slug) => path.join(dir, slug, "chef.json"))
    .filter((file) => fs.existsSync(file))
    .map((file) => JSON.parse(fs.readFileSync(file, "utf8")) as Chef);
}
