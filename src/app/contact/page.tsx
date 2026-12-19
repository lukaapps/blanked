import Image from "next/image";
import { getChef } from "@/lib/data";
import { ContactForm } from "./contact-form";

export const metadata = {
  title: "Contact Us | Blanked",
  description:
    "Get in touch with the Blanked team — questions about listing a space, booking a pop-up, or anything else.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ talent?: string | string[] }>;
}) {
  // "Contact them" on a profile links here with ?talent=their-slug
  const { talent } = await searchParams;
  const chef = typeof talent === "string" ? await getChef(talent) : null;

  return (
    <>
      <div className="flex min-h-screen flex-col lg:flex-row">
        <div className="flex flex-col justify-center gap-6 px-[9px] py-16 lg:w-1/2 lg:py-0">
          <h1 className="text-5xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
            Contact
            <br />
            us
          </h1>
          <p className="max-w-sm text-base text-ink/60">
            We&rsquo;re here to help.
          </p>
          <a
            href="#contact-form"
            className="w-fit bg-[#442220] px-10 py-4 text-sm font-semibold uppercase tracking-widest text-white transition-opacity hover:opacity-90"
          >
            Email Us
          </a>
        </div>

        <div className="relative w-full flex-1 lg:w-1/2">
          <Image
            src="/images/web/IMG_7442.jpg?v=5"
            alt=""
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </div>

      <div id="contact-form" className="mx-auto max-w-2xl px-[27px] py-24">
        <p className="text-sm font-semibold text-ink/40">
          Get in touch
        </p>
        <h2 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
          Send us a message
        </h2>
        <ContactForm
          key={chef?.slug}
          subject={chef ? `Enquiry about ${chef.name}` : ""}
        />
      </div>
    </>
  );
}
