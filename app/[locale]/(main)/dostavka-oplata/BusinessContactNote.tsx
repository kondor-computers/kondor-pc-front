import { getTranslations } from "next-intl/server";
import { getSiteContactEmail } from "@/lib/sanity/siteContacts";

export async function BusinessContactNote() {
  const ui = await getTranslations("ui");
  const contactEmail = await getSiteContactEmail();

  return (
    <p className="mt-5 text-[12px] lg:text-[14px] leading-[120%] text-muted-foreground">
      {contactEmail ? (
        <>
          {ui("writeTo")}{" "}
          <a
            href={`mailto:${contactEmail}`}
            className="text-foreground underline underline-offset-1"
          >
            {contactEmail}
          </a>{" "}
          {ui("chooseBusiness")}
        </>
      ) : (
        <>
          {ui("contactBusiness")}
        </>
      )}
    </p>
  );
}
