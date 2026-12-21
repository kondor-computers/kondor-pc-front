import type { UiTranslator } from "@/i18n/ui";
import { z } from "zod";

export const contactFormSchema = (ui: UiTranslator) => z.object({
  name: z.string().min(2, ui("enterName")),
  phone: z.string().min(10, ui("enterPhone")),
  message: z
    .string()
    .min(10, ui("describe"))
    .max(1000, ui("longMessage")),
});

export type ContactFormValues = z.infer<ReturnType<typeof contactFormSchema>>;
