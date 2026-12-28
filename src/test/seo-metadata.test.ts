/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";

const SITE_ORIGIN = "https://ai-transformation-lab.jumas.workers.dev";

const rawFiles = import.meta.glob<string>(
  ["../../index.html", "../../public/favicon.svg", "../../public/robots.txt"],
  { query: "?raw", import: "default", eager: true },
);
const ogAssets = import.meta.glob<string>("../../public/og-image.png", {
  query: "?inline",
  import: "default",
  eager: true,
});

const readRaw = (suffix: string): string =>
  Object.entries(rawFiles).find(([path]) => path.endsWith(suffix))?.[1] ?? "";

function metaContent(html: string, attr: "name" | "property", key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `<meta[^>]*\\b${attr}="${escaped}"[^>]*\\bcontent="([^"]+)"[^>]*>`,
    "i",
  );
  const reverse = new RegExp(
    `<meta[^>]*\\bcontent="([^"]+)"[^>]*\\b${attr}="${escaped}"[^>]*>`,
    "i",
  );
  return html.match(pattern)?.[1] ?? html.match(reverse)?.[1] ?? null;
}

function decodeBase64(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

describe("SEO and social preview metadata", () => {
  it("keeps the exact UTF-8 charset tag so build-time CSP injection still matches", () => {
    expect(readRaw("index.html")).toContain('<meta charset="UTF-8" />');
  });

  it("includes title, meta description, canonical URL, and SVG favicon", () => {
    const html = readRaw("index.html");
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] ?? "";
    const description = metaContent(html, "name", "description") ?? "";

    expect(title).toMatch(/AI Transformation Lab/);
    expect(title.length).toBeGreaterThan("AI Transformation Lab".length);
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(165);
    expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/" />`);
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');
  });

  it("includes complete Open Graph and Twitter card metadata pointing to the self-hosted preview image", () => {
    const html = readRaw("index.html");

    expect(metaContent(html, "property", "og:type")).toBe("website");
    expect(metaContent(html, "property", "og:site_name")).toBe("AI Transformation Lab");
    expect(metaContent(html, "property", "og:title")).toBeTruthy();
    expect(metaContent(html, "property", "og:description")).toBeTruthy();
    expect(metaContent(html, "property", "og:url")).toBe(`${SITE_ORIGIN}/`);
    expect(metaContent(html, "property", "og:image")).toBe(`${SITE_ORIGIN}/og-image.png`);
    expect(metaContent(html, "property", "og:image:width")).toBe("1200");
    expect(metaContent(html, "property", "og:image:height")).toBe("630");
    expect(metaContent(html, "property", "og:image:alt")).toBeTruthy();

    expect(metaContent(html, "name", "twitter:card")).toBe("summary_large_image");
    expect(metaContent(html, "name", "twitter:title")).toBeTruthy();
    expect(metaContent(html, "name", "twitter:description")).toBeTruthy();
    expect(metaContent(html, "name", "twitter:image")).toBe(`${SITE_ORIGIN}/og-image.png`);
    expect(metaContent(html, "name", "twitter:image:alt")).toBeTruthy();
  });

  it("ships a valid SVG favicon, a 1200x630 PNG social card, and robots.txt in public/", () => {
    expect(readRaw("public/favicon.svg")).toMatch(/^<svg[\s\S]*<\/svg>\s*$/);
    expect(readRaw("public/robots.txt")).toMatch(/Allow:\s*\//);

    const ogDataUrl = Object.values(ogAssets)[0];
    expect(ogDataUrl).toMatch(/^data:image\/png;base64,/);
    const bytes = decodeBase64(ogDataUrl);
    const view = new DataView(bytes.buffer);
    expect(Array.from(bytes.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(view.getUint32(16)).toBe(1200);
    expect(view.getUint32(20)).toBe(630);
  });
});
