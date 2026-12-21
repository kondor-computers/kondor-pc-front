import { getImageProps, type ImageProps } from "next/image";

// Match Tailwind's md and lg breakpoints even when browser lazy loading
// is unavailable. A non-matching picture needs no external fallback.
const media = {
  belowMd: "not all and (min-width: 48rem)",
  fromMd: "(min-width: 48rem)",
  belowLg: "not all and (min-width: 64rem)",
  fromLg: "(min-width: 64rem)",
};
const transparent = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

type Props = ImageProps & {
  only: keyof typeof media;
  preferred?: { src: string; media: string };
};

export function ViewportImage({ only, preferred, ...props }: Props) {
  const { props: { src, srcSet, sizes, alt, ...image } } = getImageProps(props);
  return (
    <picture className="contents">
      {preferred && (
        <source type="image/webp" media={preferred.media} srcSet={preferred.src} />
      )}
      <source media={media[only]} srcSet={srcSet ?? src} sizes={sizes} />
      <img {...image} alt={alt} src={transparent} />
    </picture>
  );
}
