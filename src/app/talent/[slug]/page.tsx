import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getChefs, getChef, getEvents } from "@/lib/data";
import { PhotoStrip } from "@/components/photo-strip";
import { Stops } from "@/components/brand-stop";
import type { Chef, TalentHero } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const chef = await getChef(slug);
  return {
    title: chef ? `${chef.name} | Blanked` : "Talent Not Found | Blanked",
  };
}

const display =
  "text-[clamp(30px,calc(3.3px+7.13vw),78px)] font-bold leading-[0.9] tracking-[-0.045em]";
const small = "text-sm font-medium leading-4";
const inset = "mx-[10.4%] lg:mx-[8.84%]"; // single photos
const pairInset = "mx-[9px] lg:mx-[8.84%]"; // pairs run wider on phones

function melbourneDate(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Date(iso).toLocaleDateString("en-AU", {
    timeZone: "Australia/Melbourne",
    ...options,
  });
}

const monthYear = (iso: string) =>
  melbourneDate(iso, { month: "long", year: "numeric" });

// 2026.12.19
const dotted = (iso: string) =>
  melbourneDate(iso, { day: "2-digit", month: "2-digit", year: "numeric" })
    .split("/")
    .reverse()
    .join(".");

// Splits the gallery into the page's photo slots. Everything is always shown;
// with around ten photos every slot is filled.
function layoutGallery(photos: string[]) {
  const queue = [...photos];
  const opener = queue.splice(0, 1);
  const pair = queue.splice(0, 2);
  const bleed = queue.splice(0, 1);
  const strip = queue.length >= 3 ? queue.splice(0, 3) : [];
  const secondPair = queue.length >= 2 ? queue.splice(0, 2) : [];
  const wide = queue.splice(0, 1);
  const rest: string[][] = [];
  while (queue.length) rest.push(queue.splice(0, rest.length % 2 ? 1 : 2));
  return { opener, pair, bleed, strip, secondPair, wide, rest };
}

function Single({
  photos,
  className,
  sizes,
}: {
  photos: string[];
  className: string;
  sizes: string;
}) {
  return photos.map((src) => (
    <div key={src} className={`relative overflow-hidden bg-divider ${className}`}>
      <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
    </div>
  ));
}

function Pair({ photos, aspect }: { photos: string[]; aspect: string }) {
  if (!photos.length) return null;
  return (
    <div className={`grid grid-cols-2 gap-[9px] ${pairInset}`}>
      <Single photos={photos} className={aspect} sizes="(max-width: 1024px) 50vw, 41vw" />
    </div>
  );
}

type CardProps = {
  heading: string;
  href: string;
  image?: string;
  tags: string[];
  date: string;
  name: string;
  action: string;
  detail: string;
  text: string;
};

function Card(c: CardProps) {
  return (
    <div>
      <p className="text-xs font-medium leading-3 text-ink/45">{c.heading}</p>
      <Link href={c.href} className="group mt-2 block bg-divider">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-divider">
          {c.image && (
            <Image
              src={c.image}
              alt=""
              fill
              sizes="(max-width: 1024px) 80vw, 41vw"
              className="object-cover"
            />
          )}
          <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
            {c.tags.filter(Boolean).map((tag) => (
              <span key={tag} className={`bg-accent px-1.5 py-0.5 text-ink ${small}`}>
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div
          className={`grid grid-cols-2 gap-x-4 gap-y-2 p-2 lg:grid-cols-[1fr_1fr_2fr] ${small}`}
        >
          <div>
            <p className="text-ink/45">{c.date}</p>
            <p>{c.name}</p>
          </div>
          <div>
            <p className="text-ink/45 transition-colors group-hover:text-accent">
              ↗ {c.action}
            </p>
            <p>{c.detail}</p>
          </div>
          <p className="col-span-2 line-clamp-2 lg:col-span-1">{c.text}</p>
        </div>
      </Link>
    </div>
  );
}

function profileCard(heading: string, chef: Chef): CardProps {
  return {
    heading,
    href: `/talent/${chef.slug}`,
    image: chef.hero?.kind === "logo" ? chef.portrait : chef.hero?.src || chef.portrait,
    tags: [chef.role, chef.cuisine ? `#${chef.cuisine}` : ""],
    date: chef.publishedAt ? dotted(chef.publishedAt) : "",
    name: chef.name,
    action: "See profile",
    detail: chef.role,
    text: chef.bio,
  };
}

export default async function TalentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const chef = await getChef(slug);
  if (!chef) notFound();

  const [allEvents, everyone] = await Promise.all([getEvents(), getChefs()]);
  const previousEvents = allEvents.filter((e) => e.chefSlug === chef.slug);

  const index = everyone.findIndex((c) => c.slug === chef.slug);
  const next = everyone[(index + 1) % everyone.length];
  const previous = everyone[(index - 1 + everyone.length) % everyone.length];

  const heroSrc = chef.hero?.src || chef.gallery?.[0] || chef.portrait;
  const hero: TalentHero = { ...chef.hero, src: heroSrc };
  const isLogo = hero.kind === "logo";

  // First paragraph opens the page, the rest sits beside the portrait.
  const [intro, ...story] = chef.bio.split(/\n\s*\n/);
  const photos = (chef.gallery ?? []).filter((src) => src !== heroSrc);
  let storyPhoto =
    chef.portrait && chef.portrait !== heroSrc ? chef.portrait : undefined;
  if (story.length && !storyPhoto) storyPhoto = photos.pop();
  if (!story.length && storyPhoto) photos.splice(1, 0, storyPhoto);
  const gallery = layoutGallery(photos);

  const details: [string, React.ReactNode][] = [["Role", chef.role]];
  if (chef.publishedAt) details.push(["Date", monthYear(chef.publishedAt)]);
  if (chef.cuisine) details.push(["Cuisine", chef.cuisine]);
  details.push([
    "Contact",
    <Link
      key="contact"
      href={`/contact?talent=${chef.slug}#contact-form`}
      className="transition-colors hover:text-accent"
    >
      ↗ Contact them
    </Link>,
  ]);

  return (
    <div className="[--nav:69px] lg:[--nav:57px]">
      {/* The hero holds still while the rest of the page slides over it */}
      <div
        className={`sticky top-[var(--nav)] z-[1] flex h-[calc(80svh-var(--nav))] items-center justify-center overflow-hidden ${
          isLogo ? "bg-white" : "bg-divider"
        }`}
      >
        {hero.src && (
          <Image
            src={hero.src}
            alt={isLogo ? `${chef.name} logo` : ""}
            fill
            priority
            sizes="100vw"
            className={
              isLogo
                ? "object-contain p-[12%]"
                : `object-cover ${hero.crop ?? "object-center"}`
            }
          />
        )}
        {isLogo ? (
          <h1 className="sr-only">{chef.name}</h1>
        ) : (
          <div
            className={`relative z-10 px-[9px] text-center text-[#fafafa] mix-blend-difference ${display}`}
          >
            {chef.publishedAt && <p>{monthYear(chef.publishedAt)}</p>}
            <p>{chef.role}</p>
            <h1>{chef.name}</h1>
          </div>
        )}
      </div>

      <div className="relative z-[3] bg-background">
        <section className="grid gap-x-6 gap-y-8 px-[9px] pt-2 lg:grid-cols-[66.6%_1fr] lg:gap-x-[8.9%]">
          <div>
            <dl className={`grid grid-cols-2 gap-x-6 gap-y-2 lg:grid-cols-4 ${small}`}>
              {details.map(([term, value]) => (
                <div key={term}>
                  <dt className="text-ink/45">{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-lg font-bold leading-none tracking-[-0.015em] lg:text-[28px]">
              {intro}
            </p>
          </div>
          {chef.spaceTypePreferences.length > 0 && (
            <div>
              <p className={`text-ink/45 ${small}`}>Spaces</p>
              <p className={small}>Looking for</p>
              <ul className="mt-2 text-lg font-bold leading-none tracking-[-0.015em] lg:text-[28px]">
                {chef.spaceTypePreferences.map((type) => (
                  <li key={type}>{type}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <div className="flex flex-col gap-16 pt-16 lg:gap-32 lg:pt-32">
          <Single
            photos={gallery.opener}
            className={`aspect-[5/6] ${inset}`}
            sizes="82vw"
          />

          {chef.statement && (
            <p
              className={`bg-[#0c0c0c] px-[9px] py-64 text-center text-[#fafafa] ${display}`}
            >
              <span className="mx-auto block max-w-[15em]">
                <Stops>{chef.statement}</Stops>
              </span>
            </p>
          )}

          <Pair photos={gallery.pair} aspect="aspect-[589/806]" />
          <Pair photos={gallery.secondPair} aspect="aspect-[589/618]" />
          <Single
            photos={gallery.bleed}
            className="aspect-[1440/1109] w-full"
            sizes="100vw"
          />
          <Single
            photos={gallery.wide}
            className={`aspect-[3/2] ${inset}`}
            sizes="82vw"
          />

          {story.length > 0 && (
            <section
              className={`grid gap-[9px] lg:grid-cols-2 lg:items-center ${pairInset}`}
            >
              <div className="flex flex-col gap-[1em] text-lg font-bold leading-none lg:pr-8">
                {story.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              {storyPhoto && (
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-divider">
                  <Image
                    src={storyPhoto}
                    alt={storyPhoto === chef.portrait ? chef.name : ""}
                    fill
                    sizes="(max-width: 1024px) 100vw, 41vw"
                    className="object-cover"
                  />
                </div>
              )}
            </section>
          )}

          {gallery.strip.length > 0 && <PhotoStrip photos={gallery.strip} />}

          {gallery.rest.map((row) =>
            row.length === 2 ? (
              <Pair key={row[0]} photos={row} aspect="aspect-[589/695]" />
            ) : (
              <Single
                key={row[0]}
                photos={row}
                className="aspect-[5/6] w-full"
                sizes="100vw"
              />
            )
          )}
        </div>

        <nav
          aria-label="More from Blanked"
          className={`grid gap-x-[9px] gap-y-12 py-32 lg:grid-cols-2 lg:py-[200px] ${inset}`}
        >
          {previousEvents.map((e) => (
            <Card
              key={e.slug}
              heading="Previous event"
              href={`/events/${e.slug}`}
              image={e.images[0]}
              tags={[e.suburb]}
              date={e.date ? dotted(e.date) : ""}
              name={e.name}
              action="See event"
              detail={`${e.suburb}, Melbourne`}
              text={e.description}
            />
          ))}
          {/* Keeps the profile cards on their own row after an odd event */}
          {previousEvents.length % 2 === 1 && <div className="hidden lg:block" />}
          {previous.slug !== next.slug && (
            <Card {...profileCard("Previous profile", previous)} />
          )}
          {next.slug !== chef.slug && <Card {...profileCard("Next profile", next)} />}
        </nav>
      </div>
    </div>
  );
}
