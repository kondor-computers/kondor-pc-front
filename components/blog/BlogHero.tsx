import { useTranslations } from "next-intl";
export default function BlogHero() {
  const ui = useTranslations("ui");
  return (
    <section className="relative">
      <div className="absolute inset-0 -z-10 " />
      <div className="container-site pt-8 lg:pt-12 pb-16">
        <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.25em] text-brand-primary">
          {ui("blogName")}
          <span className="ml-3 inline-block size-2 rounded-full bg-brand-primary align-middle" />
        </p>
        <h1 className="font-display text-[32px] font-bold uppercase leading-[110%] text-foreground md:text-[48px] lg:text-[64px]">
          {ui("guides")}
        </h1>
        <p className="mt-5 max-w-[680px] text-[14px] leading-[150%] text-muted-foreground md:text-[16px]">
          {ui("blogIntro")}
        </p>
      </div>
    </section>
  );
}
