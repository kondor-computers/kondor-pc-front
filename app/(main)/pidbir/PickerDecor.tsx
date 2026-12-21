import { ViewportImage } from "@/components/shared/ViewportImage";
import densePicker from "@/assets/decor/pidbir/decor-mob.webp";

type Props = {
  file: "decor-mob.webp" | "shadows-desk.svg" | "decor-left-desk.webp" | "decor-right-desk.webp";
  width: number;
  height: number;
};

export function PickerDecor({ file, width, height }: Props) {
  const isMobile = file === "decor-mob.webp";
  return (
    <ViewportImage
      only={isMobile ? "belowLg" : "fromLg"}
      preferred={isMobile ? { src: densePicker.src, media: "(width < 64rem) and (min-resolution: 1.5dppx)" } : undefined}
      src={`/images/pidbir/${file}`}
      width={width}
      height={height}
      alt=""
      className="object-cover"
      fetchPriority={file === "shadows-desk.svg" ? undefined : "low"}
    />
  );
}
