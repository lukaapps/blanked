import { ConfirmForm } from "./confirm-form";

export const metadata = {
  title: "Confirm your email | Blanked",
  robots: { index: false },
  referrer: "no-referrer" as const,
};

// Confirming takes a button press because some email apps open every link to
// scan it, which would use up the one-time link before the person clicks it.
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;

  return (
    <div className="mx-auto max-w-md px-[27px] pb-24 pt-32 text-center">
      <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-accent" />
      <h1 className="mt-6 text-4xl font-medium tracking-tight">
        Confirm your email
      </h1>
      <p className="mt-6 text-base leading-relaxed text-ink/60">
        One click and your account is ready.
      </p>
      <ConfirmForm token={typeof token === "string" ? token : ""} />
    </div>
  );
}
