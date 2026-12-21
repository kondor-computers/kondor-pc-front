import { seoLocale } from "@/lib/seo/locale";
import type { Build } from "@/types/build";
import { buildImageUrl } from "@/lib/build/images";
import { SITE_URL } from "@/lib/seo/constants";

type VideoObjectFields = {
  name: string;
  description: string;
  uploadDate: string;
  thumbnailUrl: string;
  contentUrl: string;
};

function normalizeSiteUrl(): string {
  return SITE_URL.replace(/\/$/, "");
}

function normalizeUploadDate(value: string): string {
  const trimmed = value.trim();
  if (/([+-]\d{2}:\d{2}|Z)$/i.test(trimmed)) return trimmed;
  if (/T/.test(trimmed)) return `${trimmed}+03:00`;
  return `${trimmed}T00:00:00+03:00`;
}

function videoObjectJsonLd(fields: VideoObjectFields) {
  const siteUrl = normalizeSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: fields.name,
    description: fields.description,
    uploadDate: normalizeUploadDate(fields.uploadDate),
    thumbnailUrl: fields.thumbnailUrl,
    contentUrl: fields.contentUrl,
    publisher: { "@id": `${siteUrl}/#organization` },
  };
}

function buildVideoObject(
  fields: Partial<VideoObjectFields>,
): object | null {
  const { name, description, uploadDate, thumbnailUrl, contentUrl } = fields;

  if (
    !name?.trim() ||
    !description?.trim() ||
    !uploadDate?.trim() ||
    !thumbnailUrl?.trim() ||
    !contentUrl?.trim()
  ) {
    return null;
  }

  return videoObjectJsonLd({
    name: name.trim(),
    description: description.trim(),
    uploadDate: uploadDate.trim(),
    thumbnailUrl: thumbnailUrl.trim(),
    contentUrl: contentUrl.trim(),
  });
}

function gameplayVideoDescription(
  build: Build,
  gameLabels: Record<string, string>,
): string {
  const gameNames = Array.from(
    new Set(
      build.fps.map((entry) => gameLabels[entry.gameSlug] ?? entry.gameSlug),
    ),
  ).slice(0, 2);

  if (seoLocale().ru) {
    const games = gameNames.join(", ") || "CS2, Warzone";
    return `Реальные тесты FPS на ПК ${build.name} в ${games} и других играх`;
  }

  if (gameNames.length >= 2) {
    return `Реальні тести FPS на ПК ${build.name} у ${gameNames.join(", ")} та інших іграх`;
  }

  if (gameNames.length === 1) {
    return `Реальні тести FPS на ПК ${build.name} у ${gameNames[0]} та інших іграх`;
  }

  return `Реальні тести FPS на ПК ${build.name} у CS2, Warzone та інших іграх`;
}

export function pcBuildVideoObjectJsonLd(
  build: Build,
  options?: { gameLabels?: Record<string, string> },
): object[] {
  const gameLabels = options?.gameLabels ?? {};
  const schemas: object[] = [];
  const { ru } = seoLocale();

  const assemblyVideo = buildVideoObject({
    name: ru ? `Видеоотчёт о ПК ${build.name} — Kondor PC` : `Відеозвіт ПК ${build.name} - Kondor PC`,
    description: ru ? `Видеоотчёт о готовом ПК ${build.name} перед отправкой` : `Відеозвіт готового ПК ${build.name} перед відправкою`,
    uploadDate: build.assemblyVideoUploadDate,
    thumbnailUrl: buildImageUrl(build.assemblyVideoPoster),
    contentUrl: build.assemblyVideoUrl,
  });
  if (assemblyVideo) schemas.push(assemblyVideo);

  const gameplayVideo = buildVideoObject({
    name: ru ? `Реальный геймплей на ${build.name} — тест FPS` : `Реальний геймплей на ${build.name} - тест FPS`,
    description: gameplayVideoDescription(build, gameLabels),
    uploadDate: build.gameplayVideoUploadDate,
    thumbnailUrl: buildImageUrl(build.gameplayVideoPoster),
    contentUrl: build.gameplayVideoUrl,
  });
  if (gameplayVideo) schemas.push(gameplayVideo);

  return schemas;
}
