// Manage talent profiles in Supabase from this Mac.
//
//   node scripts/talent.mjs check                     is everything set up?
//   node scripts/talent.mjs list                      everyone, live or hidden
//   node scripts/talent.mjs preview <folder>          show it on localhost only
//   node scripts/talent.mjs add <folder>              save to Supabase
//   node scripts/talent.mjs set <slug> <field> <value>
//   node scripts/talent.mjs publish <slug...>
//   node scripts/talent.mjs hide <slug...>
//
// <folder> holds profile.json plus photos. New people are always saved hidden;
// `add` never changes whether someone is visible. In profile.json every field
// except slug and name is optional, and fields left out are left alone:
//
//   { "slug": "nicko", "name": "Nicko", "role": "Chef", "cuisine": "Thai",
//     "statement": "One short line.", "bio": "First paragraph.\n\nSecond.",
//     "instagram": "@handle", "lookingFor": ["Restaurant"], "featured": false,
//     "portrait": "portrait.jpg", "gallery": ["1.jpg", "2.jpg"],
//     "hero": { "file": "hero.jpg", "kind": "photo", "focus": "center" } }
//
// For a hero of a person standing off-centre, add "centerX" (0 to 1, how far
// across the photo they are) and the sides are evened up around them.

import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = process.env.TALENT_ENV_FILE ?? path.join(root, ".env.talent.local");
const previewDir = path.join(root, "public/talent-preview");
const bucket = "talent-photos";
const maxSide = 2800;
const roles = ["Chef", "Supper club", "Bartender", "Sommelier", "Brand", "Market trader"];

class Problem extends Error {}

function connect() {
  if (!fs.existsSync(envFile)) throw new Problem(`Missing ${envFile}`);
  const env = Object.fromEntries(
    fs
      .readFileSync(envFile, "utf8")
      .split(/\r?\n/)
      .filter((l) => /^\s*[A-Z_]+\s*=/.test(l))
      .map((l) => {
        const i = l.indexOf("=");
        const value = l.slice(i + 1).trim().replace(/^["'“”]|["'“”]$/g, "");
        return [l.slice(0, i).trim(), value];
      })
  );
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = env;
  if (!url) throw new Problem("SUPABASE_URL is empty in .env.talent.local");
  if (!key || key.includes("PASTE"))
    throw new Problem("The secret key hasn't been pasted into .env.talent.local yet.");
  if (!isSecretKey(key))
    throw new Problem("That's not the secret key. It should start with sb_secret_ (or be the legacy service_role key).");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function isSecretKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  try {
    const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url"));
    return payload.role === "service_role";
  } catch {
    return false;
  }
}

function must({ data, error }, what) {
  if (error) throw new Problem(`${what}: ${error.message}`);
  return data;
}

function instagramUrl(value) {
  const v = String(value).trim();
  const handle = v.match(/instagram\.com\/([^/?#\s]+)/i)?.[1] ?? v.replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle))
    throw new Problem(`"${value}" isn't an Instagram handle or link`);
  return `https://www.instagram.com/${handle}/`;
}

function checkRole(role) {
  if (role && !roles.includes(role))
    throw new Problem(`role must be one of: ${roles.join(", ")}`);
}

function readProfile(folder) {
  const file = path.join(folder, "profile.json");
  if (!fs.existsSync(file)) throw new Problem(`No profile.json in ${folder}`);
  const p = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug ?? ""))
    throw new Problem("slug must be lower case words joined by dashes, e.g. kulture-club");
  if (!p.name?.trim()) throw new Problem("name is missing");
  checkRole(p.role);
  if (p.hero && !p.hero.file) throw new Problem("hero needs a file");
  if (p.hero?.kind && !["photo", "logo"].includes(p.hero.kind))
    throw new Problem("hero.kind must be photo or logo");
  if (p.hero?.focus && !["top", "center", "bottom"].includes(p.hero.focus))
    throw new Problem("hero.focus must be top, center or bottom");
  const x = p.hero?.centerX;
  if (x !== undefined && !(typeof x === "number" && x > 0.2 && x < 0.8))
    throw new Problem("hero.centerX must be a number between 0.2 and 0.8");
  return p;
}

// Upright, web-sized and stripped of metadata such as GPS location.
async function processPhoto(folder, file, { logo = false, minSide = 0, centerX } = {}) {
  let source = path.resolve(folder, file);
  if (!fs.existsSync(source)) throw new Problem(`Photo not found: ${file}`);
  let temp;
  if (/\.(heic|heif)$/i.test(source)) {
    temp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "talent-")), "photo.jpg");
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "95", source, "--out", temp], { stdio: "ignore" });
    source = temp;
  }
  let input = source;
  if (centerX !== undefined) {
    const upright = await sharp(source).rotate().toBuffer({ resolveWithObject: true });
    const { width, height } = upright.info;
    const half = Math.round(Math.min(centerX, 1 - centerX) * width);
    input = await sharp(upright.data)
      .extract({ left: Math.round(centerX * width) - half, top: 0, width: half * 2, height })
      .png()
      .toBuffer();
  }
  const image = sharp(input)
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true });
  const { data, info } = logo
    ? await image.png().toBuffer({ resolveWithObject: true })
    : await image
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: 88, mozjpeg: true })
        .toBuffer({ resolveWithObject: true });
  if (temp) fs.rmSync(path.dirname(temp), { recursive: true });
  if (Math.max(info.width, info.height) < minSide)
    console.log(`  note: ${file} is only ${info.width}x${info.height}, so it may look soft`);
  const hash = createHash("sha256").update(data).digest("hex").slice(0, 8);
  // The hash changes with the photo, so a replacement never shows a stale copy.
  const base = path.basename(file, path.extname(file)).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return {
    data,
    name: `${base}-${hash}.${logo ? "png" : "jpg"}`,
    type: logo ? "image/png" : "image/jpeg",
  };
}

async function processAll(folder, p) {
  const out = {};
  if (p.portrait) out.portrait = await processPhoto(folder, p.portrait, { minSide: 1400 });
  if (p.hero)
    out.hero = await processPhoto(folder, p.hero.file, {
      logo: p.hero.kind === "logo",
      minSide: p.hero.kind === "logo" ? 800 : 2000,
      centerX: p.hero.centerX,
    });
  if (p.gallery) {
    out.gallery = [];
    for (const file of p.gallery)
      out.gallery.push(await processPhoto(folder, file, { minSide: 1600 }));
  }
  return out;
}

async function add(folder) {
  const p = readProfile(folder);
  const db = connect();
  const photos = await processAll(folder, p); // before any writes
  const existing = must(
    await db.from("chef_profiles").select("id, visible").eq("slug", p.slug).maybeSingle(),
    "Couldn't read talent"
  );

  const upload = async (photo) => {
    const key = `${p.slug}/${photo.name}`;
    must(
      await db.storage.from(bucket).upload(key, photo.data, {
        contentType: photo.type,
        cacheControl: "31536000",
        upsert: true,
      }),
      `Couldn't upload ${photo.name}`
    );
    console.log(`  uploaded ${key}`);
    return key;
  };

  const row = { name: p.name.trim() };
  if (p.role !== undefined) row.role = p.role;
  if (p.bio !== undefined) row.bio = p.bio;
  if (p.cuisine !== undefined) row.cuisine = p.cuisine;
  if (p.statement !== undefined) row.statement = p.statement;
  if (p.instagram) row.instagram = instagramUrl(p.instagram);
  if (p.lookingFor !== undefined) row.space_type_preferences = p.lookingFor;
  if (p.featured !== undefined) row.featured = p.featured;
  if (photos.portrait) row.portrait_url = await upload(photos.portrait);
  if (photos.hero) {
    row.hero_image = await upload(photos.hero);
    row.hero_kind = p.hero.kind ?? "photo";
    row.hero_focus = p.hero.focus ?? "center";
  }
  if (photos.gallery) {
    row.gallery = [];
    for (const photo of photos.gallery) row.gallery.push(await upload(photo));
  }

  if (existing) {
    must(await db.from("chef_profiles").update(row).eq("id", existing.id), "Couldn't save");
    console.log(`Updated ${p.name} (${existing.visible ? "live" : "hidden"})`);
  } else {
    must(await db.from("chef_profiles").insert({ ...row, slug: p.slug, visible: false }), "Couldn't save");
    console.log(`Added ${p.name} (hidden)`);
  }
}

// Writes a local-only copy that the dev server shows alongside the mock talent.
async function preview(folder) {
  const p = readProfile(folder);
  const photos = await processAll(folder, p);
  const dir = path.join(previewDir, p.slug);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const save = (photo) => {
    fs.writeFileSync(path.join(dir, photo.name), photo.data);
    return `/talent-preview/${p.slug}/${photo.name}`;
  };
  const crop = { top: "object-[50%_18%]", center: "object-center", bottom: "object-bottom" };
  const chef = {
    slug: p.slug,
    name: p.name,
    role: p.role ?? "",
    bio: p.bio ?? "",
    cuisine: p.cuisine,
    statement: p.statement,
    publishedAt: new Date().toISOString(),
    quote: "",
    portrait: photos.portrait ? save(photos.portrait) : "",
    hero: photos.hero && {
      src: save(photos.hero),
      kind: p.hero.kind ?? "photo",
      crop: crop[p.hero.focus ?? "center"],
    },
    gallery: (photos.gallery ?? []).map(save),
    instagram: p.instagram ? instagramUrl(p.instagram) : "https://instagram.com",
    spaceTypePreferences: p.lookingFor ?? [],
    locationPreferences: [],
    featured: p.featured ?? false,
  };
  fs.writeFileSync(path.join(dir, "chef.json"), JSON.stringify(chef, null, 2));
  console.log(`Preview: http://localhost:3000/talent/${p.slug}`);
}

const fields = {
  name: "name", role: "role", bio: "bio", instagram: "instagram",
  cuisine: "cuisine", statement: "statement",
  lookingFor: "space_type_preferences", featured: "featured",
  heroKind: "hero_kind", heroFocus: "hero_focus",
};

async function set(slug, field, value) {
  const column = fields[field];
  if (!column || value === undefined)
    throw new Problem(`Use: set <slug> <${Object.keys(fields).join("|")}> <value>`);
  let v = value;
  if (field === "role") checkRole(value);
  if (field === "instagram") v = instagramUrl(value);
  if (field === "featured") {
    if (!["true", "false"].includes(value)) throw new Problem("featured must be true or false");
    v = value === "true";
  }
  if (field === "lookingFor") v = value.split(",").map((s) => s.trim()).filter(Boolean);
  const rows = must(
    await connect().from("chef_profiles").update({ [column]: v }).eq("slug", slug).select("name"),
    "Couldn't save"
  );
  if (!rows.length) throw new Problem(`Nobody with the slug "${slug}"`);
  console.log(`${rows[0].name}: ${field} updated`);
}

function missing(row) {
  const gaps = [];
  if (!row.role) gaps.push("role");
  if (!row.bio) gaps.push("bio");
  if (!row.cuisine) gaps.push("cuisine");
  if (!row.portrait_url) gaps.push("a portrait (also used on the Talent page)");
  if (/TODO|TBC/.test([row.name, row.role, row.bio, row.cuisine, row.statement, ...row.space_type_preferences].join(" ")))
    gaps.push("text still marked TODO or TBC");
  return gaps;
}

async function setVisible(slugs, visible) {
  if (!slugs.length) throw new Problem("Which slug?");
  const db = connect();
  const rows = must(await db.from("chef_profiles").select("*").in("slug", slugs), "Couldn't read talent");
  for (const slug of slugs) {
    const row = rows.find((r) => r.slug === slug);
    if (!row) throw new Problem(`Nobody with the slug "${slug}". Nothing was changed.`);
    const gaps = visible ? missing(row) : [];
    if (gaps.length) throw new Problem(`${row.name} isn't ready: missing ${gaps.join(", ")}. Nothing was changed.`);
  }
  // The date on the profile is the first time it went live.
  if (visible)
    must(
      await db
        .from("chef_profiles")
        .update({ published_at: new Date().toISOString() })
        .in("slug", slugs)
        .is("published_at", null),
      "Couldn't save the date"
    );
  must(await db.from("chef_profiles").update({ visible }).in("slug", slugs), "Couldn't save");
  console.log(`${visible ? "Live" : "Hidden"}: ${rows.map((r) => r.name).join(", ")}`);
}

async function list() {
  const rows = must(await connect().from("chef_profiles").select("*").order("name"), "Couldn't read talent");
  for (const r of rows) {
    const gaps = missing(r);
    console.log(`${r.visible ? "LIVE  " : "hidden"}  ${r.slug}  (${r.name}, ${r.gallery?.length ?? 0} food photos)${gaps.length ? `  missing: ${gaps.join(", ")}` : ""}`);
  }
}

async function check() {
  const db = connect();
  must(await db.from("chef_profiles").select("id").limit(1), "Key or connection problem");
  console.log("ok  key works");
  must(await db.from("chef_profiles").select("hero_image, hero_kind, hero_focus, gallery").limit(1), "Setup SQL hasn't been run");
  console.log("ok  photo fields exist");
  must(await db.from("chef_profiles").select("cuisine, statement, published_at").limit(1), "The second setup SQL (0009) hasn't been run");
  console.log("ok  cuisine, statement and date fields exist");
  const b = must(await db.storage.getBucket(bucket), "Photo bucket is missing");
  if (!b.public) throw new Problem("The talent-photos bucket isn't public");
  console.log("ok  photo bucket exists and is public");
}

const [command, ...args] = process.argv.slice(2);
const commands = {
  check, list, set,
  add: (f) => add(path.resolve(f ?? ".")),
  preview: (f) => preview(path.resolve(f ?? ".")),
  publish: (...s) => setVisible(s, true),
  hide: (...s) => setVisible(s, false),
};
try {
  if (!commands[command]) throw new Problem(`Commands: ${Object.keys(commands).join(", ")}`);
  await commands[command](...args);
} catch (e) {
  console.error(e instanceof Problem || e instanceof SyntaxError ? `Stopped: ${e.message}` : e);
  process.exitCode = 1;
}
