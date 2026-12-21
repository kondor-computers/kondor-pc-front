import type { Build, BuildImage } from "@/types/build";

export function resolveImageAlt(
  image: BuildImage | undefined,
  fallback: string,
): string {
  const alt = image?.alt?.trim();
  return alt || fallback;
}

export function resolveBuildGalleryImages(build: Build): BuildImage[] {
  if (build.galleryImages?.length) return build.galleryImages;
  if (build.heroImage) return [build.heroImage];
  return [];
}

export function resolveBuildHeroImage(build: Build): BuildImage | null {
  return resolveBuildGalleryImages(build)[0] ?? null;
}

export function buildImageUrl(
  image: BuildImage | undefined,
): string | undefined {
  return image?.url;
}
