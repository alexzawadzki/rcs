import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { loadPages, findTags, readJson, resolveToFile, siteFileExists } from "./helpers/site.mjs";

const photos = readJson("src/_data/photos.json");
const pages = loadPages();
const MAX_BYTES = 260_000;
const srcsetUrls = (srcset) => srcset.split(",").map((part) => part.trim().split(/\s+/)[0]);

describe("photo library", () => {
  for (const [key, photo] of Object.entries(photos)) {
    test(`${key}: has alt text, a credit and an Unsplash source`, () => {
      assert.ok(photo.alt.length >= 20, "alt text describes the photo");
      assert.ok(photo.photographer, "photographer recorded");
      assert.match(photo.source, /^https:\/\/unsplash\.com\/photos\//);
      assert.match(photo.unsplashId, /^photo-[\w-]+$/, "free Unsplash photos only, never premium_photo");
    });

    test(`${key}: every width is downloaded and small enough to ship`, () => {
      photo.widths.forEach((width) => {
        const file = `src/assets/photos/${key}-${width}.webp`;
        assert.ok(existsSync(file), `${file} missing, run npm run photos`);
        assert.ok(statSync(file).size <= MAX_BYTES, `${file} is ${statSync(file).size} bytes`);
      });
    });

    test(`${key}: is used on at least one page`, () => {
      assert.ok(pages.some((page) => page.html.includes(`/assets/photos/${key}-`)), "unused photo, remove it from photos.json");
    });
  }
});

describe("images on pages", () => {
  for (const page of pages) {
    test(`${page.url}: images have alt text, dimensions and published files`, () => {
      const images = findTags(page.html, "img");
      images.forEach((img) => {
        assert.ok(img.alt, `alt missing on ${img.src}`);
        assert.ok(Number(img.width) > 0 && Number(img.height) > 0, `width and height missing on ${img.src}`);
        assert.match(img.src, /\?v=[0-9a-f]{8}$/, `${img.src} must go through assetUrl`);
        [img.src, ...srcsetUrls(img.srcset)].forEach((url) => assert.ok(siteFileExists(resolveToFile(url)), `${url} missing`));
      });
      const eager = images.filter((img) => img.loading !== "lazy");
      assert.ok(eager.length <= 1, "only the hero image may load eagerly");
    });
  }

  test("every service page shows its photo", () => {
    readJson("src/_data/services.json").forEach((service) => {
      const page = pages.find((p) => p.url === `/services/${service.slug}/`);
      assert.ok(page.html.includes(`/assets/photos/${service.photo}-`), service.slug);
    });
  });
});
