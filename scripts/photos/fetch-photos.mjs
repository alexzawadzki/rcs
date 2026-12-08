// Downloads every photo in src/_data/photos.json from Unsplash's image CDN, cropped and resized
// to the ratio and widths listed there. Photos are used under the Unsplash License
// (https://unsplash.com/license). Run with: npm run photos
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..", "..");
const PHOTO_DIR = path.join(ROOT, "src", "assets", "photos");
const CDN = "https://images.unsplash.com";
// Default WebP quality; a photo with fine texture can set a lower "quality" in photos.json.
const QUALITY = 72;

const photos = JSON.parse(readFileSync(path.join(ROOT, "src", "_data", "photos.json"), "utf8"));

function variantUrl(photo, width) {
  const [ratioW, ratioH] = photo.ratio;
  const height = Math.round((width * ratioH) / ratioW);
  const params = new URLSearchParams({ w: width, h: height, fit: "crop", crop: "entropy", fm: "webp", q: photo.quality ?? QUALITY });
  return `${CDN}/${photo.unsplashId}?${params}`;
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url} failed with HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(path.join(PHOTO_DIR, file), buf);
  console.log(`saved ${file} (${buf.length} bytes)`);
}

mkdirSync(PHOTO_DIR, { recursive: true });
for (const [key, photo] of Object.entries(photos)) {
  for (const width of photo.widths) {
    await download(variantUrl(photo, width), `${key}-${width}.webp`);
  }
}
