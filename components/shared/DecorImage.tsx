import Image, { type ImageProps } from "next/image";
import { ViewportImage } from "./ViewportImage";
import steps from "@/assets/decor/home/how-it-works/bottom-shadow.webp";
import right from "@/assets/decor/home/use-cases/bottom-right-shadows-desk.webp";
import shadows from "@/assets/decor/home/use-cases/bottom-shadows-desk.webp";
import mobile from "@/assets/decor/home/use-cases/bottom-shadows-mob.webp";
import faqMobile from "@/assets/decor/home/faq/bottom-decor-mob.webp";
import faqLeft from "@/assets/decor/home/faq/left-decor-desk.webp";

// Only for the clipped placements in scripts/prepare-decor.mjs.
// Use the original responsive image outside each variant's safe range.
const dense = "(width < 64rem) and (min-resolution: 1.5dppx)";
const sources = {
  "/images/home/how-it-works/bottom-shadow.webp": { file: steps, media: null },
  "/images/home/use-cases/bottom-right-shadows-desk.webp": { file: right, media: null },
  "/images/home/use-cases/bottom-shadows-desk.webp": { file: shadows, media: null },
  "/images/home/use-cases/bottom-shadows-mob.webp": { file: mobile, media: dense },
  "/images/home/faq/bottom-decor-mob.webp": { file: faqMobile, media: dense },
  "/images/home/faq/left-decor-desk.webp": {
    file: faqLeft,
    media: "(min-width: 64rem) and (max-width: 1920px) and (max-resolution: 1dppx)",
  },
};

type Props = Omit<ImageProps, "src"> & { src: keyof typeof sources };

export function DecorImage({ src, alt, ...props }: Props) {
  const { file, media } = sources[src];
  if (file === steps) {
    return <Image {...props} alt={alt} src={file.src} unoptimized />;
  }
  return (
    <ViewportImage
      {...props}
      only={src.endsWith("-mob.webp") ? "belowLg" : "fromLg"}
      preferred={media ? { src: file.src, media } : undefined}
      alt={alt}
      src={media ? src : file.src}
      unoptimized={!media}
    />
  );
}
