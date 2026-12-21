import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PickerDecor } from "./PickerDecor";

vi.mock("@/assets/decor/pidbir/decor-mob.webp", () => ({
  default: { src: "/dense-picker.webp" },
}));

describe("PickerDecor", () => {
  it("uses a non-network fallback and keeps the dense mobile source first", () => {
    const html = renderToStaticMarkup(createElement(PickerDecor, {
      file: "decor-mob.webp", width: 873, height: 755,
    }));
    expect(html).toContain('media="(width &lt; 64rem) and (min-resolution: 1.5dppx)"');
    expect(html.indexOf("/dense-picker.webp")).toBeLessThan(html.indexOf("not all and"));
    expect(html).toContain('media="not all and (min-width: 64rem)"');
    expect(html).toMatch(/<img [^>]+src="data:image\/gif/);
    expect(html).not.toMatch(/<img [^>]+srcSet=/i);
  });

  it.each(["shadows-desk.svg", "decor-left-desk.webp", "decor-right-desk.webp"] as const)(
    "offers %s only at the desktop breakpoint", (file) => {
      const html = renderToStaticMarkup(createElement(PickerDecor, {
        file, width: 890, height: 916,
      }));
      expect(html).toContain('<source media="(min-width: 64rem)"');
      expect(html).toContain(file);
      expect(html).toMatch(/<img [^>]+src="data:image\/gif/);
      expect(html).not.toContain("/dense-picker.webp");
    },
  );
});
