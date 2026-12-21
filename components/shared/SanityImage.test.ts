import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SanityImage } from "./SanityImage";

const src = "https://cdn.sanity.io/images/example/production/photo.jpg?w=960&h=960&fit=crop";
const sizes = "(min-width: 1280px) 320px, 90vw";

function render(props: Partial<React.ComponentProps<typeof SanityImage>>) {
  return renderToStaticMarkup(React.createElement(SanityImage, {
    src, alt: "PC", fill: true, sizes, quality: 85, ...props,
  }));
}

describe("Sanity image selection", () => {
  it("uses layout width for lazy thumbnails and keeps crop and quality", () => {
    const html = render({profile: "thumbnail"});
    expect(html).toContain(`sizes="auto, ${sizes}"`);
    expect(html).toContain("w=240&amp;h=240&amp;fit=crop&amp;auto=format&amp;q=85 240w");
    expect(html).toContain("loading=\"lazy\"");
  });

  it("uses the same explicit sizes and candidates for preload and eager image", () => {
    const html = render({profile: "square", priority: true});
    expect(html).not.toContain("auto, ");
    expect(html.split(sizes)).toHaveLength(3);
    expect(html.split(" 320w")).toHaveLength(3);
    expect(html).toContain("loading=\"eager\"");
  });

  it("retains the explicit PC grid width even on lazy cards", () => {
    const html = render({profile: "pcGrid"});
    expect(html).toContain(`sizes="${sizes}"`);
    expect(html).toContain(" 320w");
  });

  it("does not apply the new profiles to other hosts or unprofiled heroes", () => {
    const external = {src: "https://images.unsplash.com/photo-example"};
    expect(render({...external, profile: "thumbnail"})).toBe(render(external));
    expect(render({})).not.toContain(" 240w");
    expect(render({})).not.toContain("auto, ");
  });
});
