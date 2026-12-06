const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const ROOT = __dirname;
const GROUPS = [
  { source: 'public/media', output: 'public/optimized/media', width: 320, height: 240 },
  { source: 'public/photos', output: 'public/optimized/photos', width: 800, height: 1100 },
  { source: 'public/figma-assets', output: 'public/optimized/figma-assets', width: 1000, height: 1000 }
];
const IMAGE_FILE = /\.(?:jpe?g|png)$/i;

async function buildOptimizedAssets() {
  for (const group of GROUPS) {
    const sourceDirectory = path.join(ROOT, group.source);
    const outputDirectory = path.join(ROOT, group.output);
    await fs.mkdir(outputDirectory, { recursive: true });
    const files = (await fs.readdir(sourceDirectory)).filter((file) => IMAGE_FILE.test(file));

    for (const file of files) {
      const source = path.join(sourceDirectory, file);
      const output = path.join(outputDirectory, file.replace(IMAGE_FILE, '.webp'));
      await sharp(source)
        .rotate()
        .resize({ width: group.width, height: group.height, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80, effort: 5, alphaQuality: 90 })
        .toFile(output);
      console.log(`Optimized ${group.source}/${file}`);
    }
  }
}

buildOptimizedAssets().catch((error) => {
  console.error('Image optimization failed:', error);
  process.exitCode = 1;
});
