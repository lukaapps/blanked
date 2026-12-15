import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getChef, getEvents } from "@/lib/data";
import { BackButton } from "@/components/back-button";
import { Stops } from "@/components/brand-stop";
import type { TalentHero } from "@/lib/types";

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

const sectionLabel = "text-sm font-semibold text-ink/40";
const section = "mt-24 px-[9px]";

// "https://www.instagram.com/some.handle/" -> "@some.handle"
function instagramHandle(url: string) {
  const handle = url.match(/instagram\.com\/([^/?#]+)/)?.[1];
  return handle ? `@${handle}` : "Instagram";
}

// Gallery rhythm: a pair side by side, then one full-bleed, repeated.
function galleryRows(photos: string[]) {
  const rows: string[][] = [];
  let i = 0;
  while (i < photos.length) {
    const size = rows.length % 2 === 0 ? 2 : 1;
    rows.push(photos.slice(i, i + size));
    i += size;
  }
  return rows;
}

export default async function TalentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const chef = await getChef(slug);
  if (!chef) notFound();

  const allEvents = await getEvents();
  const previousEvents = allEvents.filter((e) => e.chefSlug === chef.slug);

  const heroSrc = chef.hero?.src || chef.gallery?.[0] || chef.portrait;
  const hero: TalentHero = { ...chef.hero, src: heroSrc };
  const isLogo = hero.kind === "logo";
  const gallery = (chef.gallery ?? []).filter((src) => src !== heroSrc);
  // When the portrait is already the hero, don't show it twice.
  const showPortrait = Boolean(chef.portrait) && chef.portrait !== heroSrc;

  return (
    <div className="pb-24">
      <div className="relative">
        <BackButton
          fallbackHref="/talent"
          ariaLabel="Back to all talent"
          className="absolute left-4 top-4 z-10 flex h-9 w-9 items-center justify-center bg-white/90 text-ink transition-colors hover:bg-white"
        />
        <div
          className={`relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-auto lg:h-[88vh] ${
            isLogo ? "bg-white" : "bg-divider"
          }`}
        >
          {hero.src && (
            <Image
              src={hero.src}
              alt={chef.name}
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
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-divider px-[9px] py-6 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-ink/40">Role</dt>
          <dd className="mt-0.5 text-sm">{chef.role}</dd>
        </div>
        {chef.spaceTypePreferences.length > 0 && (
          <div>
            <dt className="text-sm text-ink/40">Looking for</dt>
            <dd className="mt-0.5 text-sm">
              {chef.spaceTypePreferences.join(", ")}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-sm text-ink/40">Instagram</dt>
          <dd className="mt-0.5 text-sm">
            <a
              href={chef.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-accent"
            >
              {instagramHandle(chef.instagram)}
            </a>
          </dd>
        </div>
      </dl>

      <div className="px-[9px] pt-12 lg:pt-16">
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
          {chef.name}
        </h1>
      </div>

      {showPortrait ? (
        <section
          className={`${section} grid gap-8 lg:grid-cols-2 lg:gap-x-[9px]`}
        >
          <div className="relative aspect-[3/4] w-full overflow-hidden bg-divider">
            <Image
              src={chef.portrait}
              alt={chef.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="lg:sticky lg:top-32 lg:self-start lg:pl-10">
            <p className={sectionLabel}>About</p>
            <p className="mt-6 text-2xl font-medium leading-[1.2] tracking-tight sm:text-3xl">
              <Stops>{chef.bio}</Stops>
            </p>
          </div>
        </section>
      ) : (
        <section className={section}>
          <p className={sectionLabel}>About</p>
          <p className="mt-6 text-3xl font-medium leading-[1.15] tracking-tight sm:text-4xl lg:text-5xl">
            <Stops>{chef.bio}</Stops>
          </p>
        </section>
      )}

      {gallery.length > 0 && (
        <div className="mt-24 flex flex-col gap-[9px]">
          {galleryRows(gallery).map((row) =>
            row.length === 2 ? (
              <div
                key={row[0]}
                className="grid gap-[9px] px-[9px] sm:grid-cols-2"
              >
                {row.map((src) => (
                  <div
                    key={src}
                    className="relative aspect-[3/4] w-full overflow-hidden bg-divider"
                  >
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div
                key={row[0]}
                className="relative aspect-[4/5] w-full overflow-hidden bg-divider sm:aspect-[16/9]"
              >
                <Image
                  src={row[0]}
                  alt=""
                  fill
                  sizes="100vw"
                  className="object-cover"
                />
              </div>
            )
          )}
        </div>
      )}

      {previousEvents.length > 0 && (
        <section className={section}>
          <p className={sectionLabel}>Previous Events</p>
          <div className="mt-8 grid gap-[9px] sm:grid-cols-2">
            {previousEvents.map((e) => (
              <Link
                key={e.slug}
                href={`/events/${e.slug}`}
                className="group block"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-divider">
                  {e.images[0] && (
                    <Image
                      src={e.images[0]}
                      alt={e.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </div>
                <p className="mt-3 text-xl font-medium text-ink">{e.name}</p>
                <p className="mt-1 text-sm font-medium text-ink/45">
                  {e.suburb}, Melbourne
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
