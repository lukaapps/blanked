import Image from "next/image";
import { aboutImage } from "@/lib/mock-data";
import Link from "next/link";
import { Stops } from "@/components/brand-stop";

export const metadata = {
  title: "About | Blanked",
  description:
    "Blanked is a marketplace for hospitality space in Melbourne — pop-ups, residencies, and long term.",
};

const label =
 "text-sm font-semibold text-ink/40";
const statement =
  "font-bold tracking-tight leading-[1.1] text-3xl sm:text-4xl lg:text-5xl";
const bodyText = "text-base font-light leading-relaxed text-ink/70";

const whoWeWorkWith = [
  {
    title: "Talent",
    items: [
      "Chefs",
      "Supper clubs",
      "Food and drink brands",
      "Producers",
      "Suppliers",
      "Retailers",
    ],
  },
  {
    title: "Venues",
    items: [
      "Cafes",
      "Restaurants",
      "Event spaces",
      "Markets",
      "Dark kitchens",
      "Bars",
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="pb-24">
      {/* Opening statement, full width */}
      <section className="px-[9px] pt-12 lg:pt-20">
        <p className={label}>About</p>
        <h1 className={`mt-6 max-w-6xl ${statement}`}>
          <Stops>Blanked is a marketplace for hospitality space.</Stops>
        </h1>
      </section>

      {/* The one photo. Left column on desktop, scrolls past while the copy pins */}
      <section className="mt-16 grid gap-y-10 px-[9px] lg:mt-24 lg:grid-cols-2 lg:gap-x-[9px]">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-divider lg:aspect-[7/10]">
          <Image
            src={aboutImage}
            alt=""
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col gap-6 lg:sticky lg:top-32 lg:self-start lg:pl-10">
          <p className={label}>How it works</p>
          <p className={bodyText}>
            Create a profile, browse available spaces by location, type,
            price, and submit a booking request in minutes. Once confirmed,
            Blanked handles the agreement and payment. If you&rsquo;re a
            venue, list your space in under ten minutes and start receiving
            booking requests from vetted hospitality talent. If you&rsquo;re a
            customer, find what&rsquo;s on, pick your date, and follow the
            links to book your spot — all on Blanked.
          </p>

          <div className="flex flex-col gap-8 pt-4">
            <div>
              <p className={label}>Contact</p>
              <a
                href="mailto:Jamie@blanked.melbourne"
                className="mt-3 block text-xl font-bold tracking-tight transition-colors hover:text-accent sm:text-2xl"
              >
                Jamie@blanked.melbourne
              </a>
            </div>
            <div>
              <p className={label}>Socials</p>
              <a
                href="https://www.instagram.com/blanked.melbourne/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 block text-xl font-bold tracking-tight transition-colors hover:text-accent sm:text-2xl"
              >
                Instagram
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Statement after the pinned block */}
      <section className="mt-40 px-[9px]">
        <p className={label}>Why now</p>
        <p className={`mt-6 ${statement}`}>
          <Stops>Blanked has been years in the making: a platform that gives hospitality talent the tools to trade independently, gives venues a simple way to activate their space, and gives Melbourne somewhere to find out what’s on.</Stops>
        </p>
      </section>

      {/* Working with: talent and venues, centred on the page on desktop */}
      <section className="mt-40 px-[9px] lg:flex lg:justify-center">
        <div>
          <p className="text-sm font-semibold text-ink">Working with</p>
          <div className="mt-6 grid gap-y-10 sm:grid-cols-2 sm:gap-x-[9px] lg:grid-cols-[auto_auto] lg:gap-x-32">
            {whoWeWorkWith.map((group) => (
              <div key={group.title}>
                <p className={label}>{group.title}</p>
                <ul className="mt-3">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="text-2xl font-bold leading-[1.1] tracking-tight sm:text-3xl"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing tagline, ruled off above to match the footer line below */}
      <section className="mt-40 flex flex-col items-start gap-8 border-t border-divider px-[9px] pt-24">
        <p className={`max-w-6xl ${statement}`}>
          <Stops>The city has space. Let’s use it.</Stops>
        </p>
        <Link
          href="/browse-spaces"
          className="inline-flex w-fit bg-[#442220] px-10 py-4 text-sm font-semibold uppercase tracking-widest text-white transition-opacity hover:opacity-90"
        >
          Browse spaces
        </Link>
      </section>

    </div>
  );
}
