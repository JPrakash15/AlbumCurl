import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';

/**
 * Digital Wedding Album — Batch Image Processor (Sharp)
 * Splits double-page spreads into left/right pages, generates high-res WebP previews,
 * creates responsive thumbnails, and outputs the album manifest JSON.
 */

// Target resolutions and compression settings
const CONFIG = {
  previewSpreadWidth: 2800,
  previewPageWidth: 1400,
  thumbnailSpreadWidth: 600,
  thumbnailPageWidth: 300,
  webpQuality: 85,
  thumbnailQuality: 75,
  supportedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
  concurrency: 4, // Max concurrent sharp operations to prevent memory spikes
};

function getFileHash(filePath) {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('md5').update(buffer).digest('hex');
}

export async function processAlbumSpreads({
  inputDir,
  outputDir,
  albumId = 'wedding-demo',
  title = 'Wedding Memories',
  coupleNames = 'Elena & Alexander',
  eventDate = '2026-11-18',
  coverFile = null,
}) {
  console.log(`\n========================================`);
  console.log(`📸 DIGITAL WEDDING ALBUM IMAGE PROCESSOR`);
  console.log(`Album: "${title}" [${albumId}]`);
  console.log(`Input Directory: ${inputDir}`);
  console.log(`Output Directory: ${outputDir}`);
  console.log(`========================================\n`);

  if (!fs.existsSync(inputDir)) {
    throw new Error(`Input directory does not exist: ${inputDir}`);
  }

  // Ensure output directory structure
  const previewsDir = path.join(outputDir, 'previews');
  const thumbsDir = path.join(outputDir, 'thumbnails');
  const originalsDir = path.join(outputDir, 'originals');

  [outputDir, previewsDir, thumbsDir, originalsDir].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });

  // Read and sort input files naturally
  const allFiles = fs.readdirSync(inputDir).filter((file) => {
    const ext = path.extname(file).toLowerCase();
    return CONFIG.supportedExtensions.includes(ext);
  });

  allFiles.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  if (allFiles.length === 0) {
    throw new Error(`No supported image files found in ${inputDir}`);
  }

  console.log(`Found ${allFiles.length} candidate images.`);

  // Validation & Duplicate Detection
  const validFiles = [];
  const seenHashes = new Map();
  const errors = [];

  for (const filename of allFiles) {
    const filePath = path.join(inputDir, filename);

    // Skip if it's the explicitly specified cover
    if (coverFile && path.resolve(filePath) === path.resolve(coverFile)) {
      continue;
    }

    try {
      // Duplicate detection
      const hash = getFileHash(filePath);
      if (seenHashes.has(hash)) {
        errors.push({
          file: filename,
          reason: `Duplicate of ${seenHashes.get(hash)} (identical content hash)`,
        });
        continue;
      }
      seenHashes.set(hash, filename);

      // Metadata check with sharp
      const meta = await sharp(filePath).metadata();
      if (!meta.width || !meta.height) {
        errors.push({ file: filename, reason: 'Invalid or corrupt image dimensions' });
        continue;
      }

      const aspectRatio = meta.width / meta.height;
      // Wedding spread check: expected aspect ratio is roughly landscape (>= 1.2)
      if (aspectRatio < 1.0) {
        console.warn(`⚠️ Warning: ${filename} is portrait (${meta.width}x${meta.height}). Single page or vertical layout.`);
      }

      validFiles.push({
        filename,
        filePath,
        width: meta.width,
        height: meta.height,
        aspectRatio,
        format: meta.format,
      });
    } catch (err) {
      errors.push({ file: filename, reason: `Failed to inspect image: ${err.message}` });
    }
  }

  if (errors.length > 0) {
    console.warn(`\n⚠️ ${errors.length} files had warnings/errors:`);
    errors.forEach((e) => console.warn(`   - ${e.file}: ${e.reason}`));
  }

  console.log(`\nValid spreads to process: ${validFiles.length}`);

  // Process Cover Image
  let coverFilename = 'cover.webp';
  let coverThumbFilename = 'cover-thumb.webp';
  let processedCover = false;

  const actualCoverPath = coverFile && fs.existsSync(coverFile) ? coverFile : null;

  if (actualCoverPath) {
    console.log(`\nProcessing custom cover image: ${path.basename(actualCoverPath)}...`);
    const coverMeta = await sharp(actualCoverPath).metadata();
    
    // Copy original cover
    fs.copyFileSync(actualCoverPath, path.join(originalsDir, path.basename(actualCoverPath)));

    // Generate cover preview
    await sharp(actualCoverPath)
      .resize({ width: 1400, height: 1800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: CONFIG.webpQuality })
      .toFile(path.join(outputDir, coverFilename));

    // Generate cover thumbnail
    await sharp(actualCoverPath)
      .resize({ width: 400, height: 500, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: CONFIG.thumbnailQuality })
      .toFile(path.join(outputDir, coverThumbFilename));

    processedCover = true;
  }

  // Process spreads with controlled concurrency
  const spreadsManifest = [];
  let pageCounter = 1;

  for (let i = 0; i < validFiles.length; i += CONFIG.concurrency) {
    const batch = validFiles.slice(i, i + CONFIG.concurrency);
    const batchPromises = batch.map(async (item, batchIndex) => {
      const spreadIndex = i + batchIndex + 1;
      const spreadId = `spread-${String(spreadIndex).padStart(3, '0')}`;
      const leftPageNum = pageCounter++;
      const rightPageNum = pageCounter++;

      const originalDest = path.join(originalsDir, item.filename);
      // Copy original JPEG without overwriting
      if (!fs.existsSync(originalDest)) {
        fs.copyFileSync(item.filePath, originalDest);
      }

      const spreadPreviewPath = path.join(previewsDir, `${spreadId}.webp`);
      const leftPreviewPath = path.join(previewsDir, `${spreadId}-left.webp`);
      const rightPreviewPath = path.join(previewsDir, `${spreadId}-right.webp`);

      const spreadThumbPath = path.join(thumbsDir, `${spreadId}.webp`);
      const leftThumbPath = path.join(thumbsDir, `${spreadId}-left.webp`);
      const rightThumbPath = path.join(thumbsDir, `${spreadId}-right.webp`);

      const pipeline = sharp(item.filePath);
      const meta = await pipeline.metadata();
      const halfWidth = Math.floor(meta.width / 2);

      // 1. Full spread preview
      await sharp(item.filePath)
        .resize({ width: CONFIG.previewSpreadWidth, withoutEnlargement: true })
        .webp({ quality: CONFIG.webpQuality })
        .toFile(spreadPreviewPath);

      // 2. Full spread thumbnail
      await sharp(item.filePath)
        .resize({ width: CONFIG.thumbnailSpreadWidth, withoutEnlargement: true })
        .webp({ quality: CONFIG.thumbnailQuality })
        .toFile(spreadThumbPath);

      // 3. Extract and optimize Left Page
      await sharp(item.filePath)
        .extract({ left: 0, top: 0, width: halfWidth, height: meta.height })
        .resize({ width: CONFIG.previewPageWidth, withoutEnlargement: true })
        .webp({ quality: CONFIG.webpQuality })
        .toFile(leftPreviewPath);

      await sharp(item.filePath)
        .extract({ left: 0, top: 0, width: halfWidth, height: meta.height })
        .resize({ width: CONFIG.thumbnailPageWidth, withoutEnlargement: true })
        .webp({ quality: CONFIG.thumbnailQuality })
        .toFile(leftThumbPath);

      // 4. Extract and optimize Right Page
      await sharp(item.filePath)
        .extract({ left: halfWidth, top: 0, width: meta.width - halfWidth, height: meta.height })
        .resize({ width: CONFIG.previewPageWidth, withoutEnlargement: true })
        .webp({ quality: CONFIG.webpQuality })
        .toFile(rightPreviewPath);

      await sharp(item.filePath)
        .extract({ left: halfWidth, top: 0, width: meta.width - halfWidth, height: meta.height })
        .resize({ width: CONFIG.thumbnailPageWidth, withoutEnlargement: true })
        .webp({ quality: CONFIG.thumbnailQuality })
        .toFile(rightThumbPath);

      return {
        id: spreadId,
        sequence: spreadIndex,
        originalFile: item.filename,
        originalDimensions: { width: meta.width, height: meta.height },
        pageStart: leftPageNum,
        pageEnd: rightPageNum,
        spreadPreview: `previews/${spreadId}.webp`,
        spreadThumbnail: `thumbnails/${spreadId}.webp`,
        leftPage: {
          pageNumber: leftPageNum,
          preview: `previews/${spreadId}-left.webp`,
          thumbnail: `thumbnails/${spreadId}-left.webp`,
        },
        rightPage: {
          pageNumber: rightPageNum,
          preview: `previews/${spreadId}-right.webp`,
          thumbnail: `thumbnails/${spreadId}-right.webp`,
        },
      };
    });

    const batchResults = await Promise.all(batchPromises);
    spreadsManifest.push(...batchResults);

    const progress = Math.min(100, Math.round(((i + batch.length) / validFiles.length) * 100));
    console.log(`Processed ${i + batch.length}/${validFiles.length} spreads (${progress}%)`);
  }

  // If no separate cover provided, generate elegant cover from first spread or dedicated layout
  if (!processedCover && spreadsManifest.length > 0) {
    console.log(`Generating elegant cover asset from first spread...`);
    const firstSpreadOriginal = path.join(originalsDir, spreadsManifest[0].originalFile);
    const meta = await sharp(firstSpreadOriginal).metadata();
    const halfWidth = Math.floor(meta.width / 2);

    // Use right half or full crop for cover
    await sharp(firstSpreadOriginal)
      .extract({ left: halfWidth, top: 0, width: meta.width - halfWidth, height: meta.height })
      .resize({ width: 1400, height: 1800, fit: 'cover' })
      .webp({ quality: CONFIG.webpQuality })
      .toFile(path.join(outputDir, coverFilename));

    await sharp(firstSpreadOriginal)
      .extract({ left: halfWidth, top: 0, width: meta.width - halfWidth, height: meta.height })
      .resize({ width: 400, height: 500, fit: 'cover' })
      .webp({ quality: CONFIG.thumbnailQuality })
      .toFile(path.join(outputDir, coverThumbFilename));
  }

  // Construct final Album Manifest JSON
  const firstSpreadMeta = validFiles[0];
  const spreadPxW = firstSpreadMeta?.width || 2800;
  const spreadPxH = firstSpreadMeta?.height || 1800;
  const singlePxW = Math.round(spreadPxW / 2);
  const singleRatio = singlePxW / spreadPxH;
  const spreadRatio = spreadPxW / spreadPxH;

  const dimensions = {
    unit: 'in',
    pageWidth: parseFloat((singlePxW / 300).toFixed(1)),
    pageHeight: parseFloat((spreadPxH / 300).toFixed(1)),
    spreadWidth: parseFloat((spreadPxW / 300).toFixed(1)),
    spreadHeight: parseFloat((spreadPxH / 300).toFixed(1)),
    aspectRatio: singleRatio,
    spreadAspectRatio: spreadRatio,
  };

  const manifest = {
    albumId,
    title,
    coupleNames,
    eventDate,
    createdAt: new Date().toISOString(),
    cover: coverFilename,
    coverThumbnail: coverThumbFilename,
    backCover: 'back-cover.webp',
    totalSpreads: spreadsManifest.length,
    totalPages: spreadsManifest.length * 2,
    aspectRatio: singleRatio,
    spreadAspectRatio: spreadRatio,
    dimensions,
    spreads: spreadsManifest,
  };

  const manifestPath = path.join(outputDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

  console.log(`\n✅ Processing complete!`);
  console.log(`📄 Manifest written to: ${manifestPath}`);
  console.log(`📖 Total Spreads: ${manifest.totalSpreads} (${manifest.totalPages} individual pages)`);
  console.log(`📁 WebP previews & thumbnails generated successfully.\n`);

  return manifest;
}

// CLI direct execution support
if (process.argv[1] && process.argv[1].endsWith('process-spreads.js')) {
  const args = process.argv.slice(2);
  const inputDir = args[0] || path.join(process.cwd(), 'sample-spreads');
  const outputDir = args[1] || path.join(process.cwd(), 'public', 'albums', 'wedding-demo');

  processAlbumSpreads({ inputDir, outputDir })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal processing error:', err);
      process.exit(1);
    });
}
