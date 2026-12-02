import { imageSize } from "image-size";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const publicDir = path.join(root, "public");
const extensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)));
    } else if (extensions.has(path.extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }
  return files;
}

const files = await walk(publicDir);
const dimensions = {};

for (const file of files) {
  const buffer = await readFile(file);
  const size = imageSize(buffer);
  if (!size.width || !size.height) {
    throw new Error(`No dimensions for ${file}`);
  }
  const src = `/${path.relative(publicDir, file).split(path.sep).join("/")}`;
  dimensions[src] = { width: size.width, height: size.height };
}

await mkdir(path.join(root, "lib"), { recursive: true });
const source = `export const imageDimensions: Record<string, { width: number; height: number }> = ${JSON.stringify(dimensions, null, 2)};\n`;
await writeFile(path.join(root, "lib", "image-dimensions.ts"), source);

const favicon = path.join(publicDir, "favicon.png");
await sharp(favicon).resize(192, 192).png().toFile(path.join(publicDir, "android-chrome-192x192.png"));
await sharp(favicon).resize(256, 256).png().toFile(path.join(publicDir, "android-chrome-256x256.png"));
