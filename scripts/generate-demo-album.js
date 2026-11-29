import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { processAlbumSpreads } from './process-spreads.js';

/**
 * Generates sample high-res wedding spreads with simple, clean, elegant layout.
 * Avoids verbose typography blocks — keeps the focus on clean photography composition.
 */

const SPREAD_WIDTH = 2800;
const SPREAD_HEIGHT = 1800;

const THEMES = [
  { bg1: '#181715', bg2: '#24211d', accent: '#d4af37', title: 'THE CEREMONY' },
  { bg1: '#171d22', bg2: '#202930', accent: '#c5a059', title: 'THE VOWS' },
  { bg1: '#221a1c', bg2: '#2f2426', accent: '#e6c280', title: 'PORTRAITS' },
  { bg1: '#1b1f1c', bg2: '#252c27', accent: '#d8b979', title: 'THE RECEPTION' },
  { bg1: '#18171e', bg2: '#23202b', accent: '#e0b870', title: 'FIRST DANCE' },
  { bg1: '#211815', bg2: '#2e221d', accent: '#c99a4c', title: 'SEND-OFF' },
];

function escapeXml(unsafe) {
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function createSpreadSvg(index, total, theme, coupleNames = 'Elena & Alexander') {
  const leftPageNum = index * 2 - 1;
  const rightPageNum = index * 2;
  const halfW = SPREAD_WIDTH / 2;
  const safeTitle = escapeXml(theme.title);

  return `
  <svg width="${SPREAD_WIDTH}" height="${SPREAD_HEIGHT}" viewBox="0 0 ${SPREAD_WIDTH} ${SPREAD_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="leftGlow" cx="40%" cy="45%" r="65%">
        <stop offset="0%" stop-color="${theme.bg2}" />
        <stop offset="100%" stop-color="${theme.bg1}" />
      </radialGradient>
      <radialGradient id="rightGlow" cx="60%" cy="45%" r="65%">
        <stop offset="0%" stop-color="${theme.bg2}" />
        <stop offset="100%" stop-color="${theme.bg1}" />
      </radialGradient>
      <!-- Subtle Center Spine Crease -->
      <linearGradient id="spineShadow" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="rgba(0,0,0,0)" />
        <stop offset="48%" stop-color="rgba(0,0,0,0.3)" />
        <stop offset="50%" stop-color="rgba(0,0,0,0.55)" />
        <stop offset="52%" stop-color="rgba(0,0,0,0.3)" />
        <stop offset="100%" stop-color="rgba(0,0,0,0)" />
      </linearGradient>
      <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${theme.accent}" />
        <stop offset="50%" stop-color="#fff5c8" />
        <stop offset="100%" stop-color="${theme.accent}" />
      </linearGradient>
    </defs>

    <!-- LEFT PAGE -->
    <rect x="0" y="0" width="${halfW}" height="${SPREAD_HEIGHT}" fill="url(#leftGlow)" />
    <!-- RIGHT PAGE -->
    <rect x="${halfW}" y="0" width="${halfW}" height="${SPREAD_HEIGHT}" fill="url(#rightGlow)" />

    <!-- LEFT PAGE CONTENT: Minimal Fine-Art Mat Frame -->
    <g transform="translate(120, 120)">
      <rect x="0" y="0" width="${halfW - 240}" height="${SPREAD_HEIGHT - 240}" fill="none" stroke="${theme.accent}" stroke-opacity="0.25" stroke-width="1.5" />
      <rect x="40" y="40" width="${halfW - 320}" height="${SPREAD_HEIGHT - 320}" fill="#0d0e11" opacity="0.45" />

      <!-- Minimal Title -->
      <text x="${(halfW - 240) / 2}" y="320" font-family="'Times New Roman', serif" font-size="44" letter-spacing="8" fill="#ffffff" text-anchor="middle" font-weight="300">
        ${safeTitle}
      </text>

      <line x1="${(halfW - 240) / 2 - 40}" y1="360" x2="${(halfW - 240) / 2 + 40}" y2="360" stroke="${theme.accent}" stroke-width="1" stroke-opacity="0.6" />

      <!-- Page Number -->
      <text x="50" y="${SPREAD_HEIGHT - 280}" font-family="'Times New Roman', serif" font-size="18" letter-spacing="2" fill="#777">
        ${String(leftPageNum).padStart(2, '0')}
      </text>
    </g>

    <!-- RIGHT PAGE CONTENT: Elegant Monogram & Clean Layout -->
    <g transform="translate(${halfW + 120}, 120)">
      <rect x="0" y="0" width="${halfW - 240}" height="${SPREAD_HEIGHT - 240}" fill="none" stroke="${theme.accent}" stroke-opacity="0.25" stroke-width="1.5" />
      <rect x="40" y="40" width="${halfW - 320}" height="${SPREAD_HEIGHT - 320}" fill="#0d0e11" opacity="0.45" />

      <!-- Minimal Crest -->
      <circle cx="${(halfW - 240) / 2}" cy="${(SPREAD_HEIGHT - 240) / 2}" r="120" fill="none" stroke="url(#gold)" stroke-width="1" stroke-opacity="0.4" />
      <text x="${(halfW - 240) / 2}" y="${(SPREAD_HEIGHT - 240) / 2 + 15}" font-family="'Times New Roman', serif" font-size="52" letter-spacing="4" fill="url(#gold)" text-anchor="middle" font-weight="300">
        E &amp; A
      </text>

      <!-- Page Number -->
      <text x="${halfW - 290}" y="${SPREAD_HEIGHT - 280}" font-family="'Times New Roman', serif" font-size="18" letter-spacing="2" fill="#777" text-anchor="end">
        ${String(rightPageNum).padStart(2, '0')}
      </text>
    </g>

    <!-- Center Spine Crease -->
    <rect x="${halfW - 70}" y="0" width="140" height="${SPREAD_HEIGHT}" fill="url(#spineShadow)" />
  </svg>
  `;
}

function createCoverSvg(coupleNames = 'Elena & Alexander', date = 'NOVEMBER 18, 2026') {
  const width = 1400;
  const height = 1800;
  const safeCouple = escapeXml(coupleNames.toUpperCase());
  const safeDate = escapeXml(date);

  return `
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="coverBg" cx="45%" cy="40%" r="65%">
        <stop offset="0%" stop-color="#221c19" />
        <stop offset="100%" stop-color="#110e0c" />
      </radialGradient>
      <linearGradient id="goldFoil" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#d4af37" />
        <stop offset="50%" stop-color="#fceda2" />
        <stop offset="100%" stop-color="#b8860b" />
      </linearGradient>
    </defs>

    <rect width="${width}" height="${height}" fill="url(#coverBg)" />

    <!-- Inset Frame -->
    <rect x="60" y="60" width="${width - 120}" height="${height - 120}" fill="none" stroke="#2a221d" stroke-width="3" rx="4" />
    <rect x="75" y="75" width="${width - 150}" height="${height - 150}" fill="none" stroke="url(#goldFoil)" stroke-width="1.2" stroke-opacity="0.35" />

    <!-- Minimal Center Monogram -->
    <g transform="translate(${width / 2}, 420)">
      <polygon points="0,-70 55,-30 55,35 0,75 -55,35 -55,-30" fill="none" stroke="url(#goldFoil)" stroke-width="1.5" />
      <text y="14" font-family="'Times New Roman', serif" font-size="44" fill="url(#goldFoil)" text-anchor="middle" font-weight="300" letter-spacing="4">
        E&amp;A
      </text>
    </g>

    <!-- Couple Names & Date (Short & Clean) -->
    <g transform="translate(${width / 2}, 880)">
      <text y="0" font-family="'Times New Roman', serif" font-size="52" letter-spacing="10" fill="url(#goldFoil)" text-anchor="middle" font-weight="400">
        ${safeCouple}
      </text>

      <line x1="-120" y1="45" x2="120" y2="45" stroke="url(#goldFoil)" stroke-width="1" stroke-opacity="0.5" />

      <text y="100" font-family="'Times New Roman', serif" font-size="20" letter-spacing="6" fill="#dedede" text-anchor="middle">
        WEDDING ALBUM
      </text>

      <text y="150" font-family="'Times New Roman', serif" font-size="16" letter-spacing="4" fill="#999" text-anchor="middle">
        ${safeDate}
      </text>
    </g>
  </svg>
  `;
}

export async function generateDemoAlbum(spreadCount = 5) {
  const rawSpreadsDir = path.join(process.cwd(), 'sample-spreads');
  if (!fs.existsSync(rawSpreadsDir)) {
    fs.mkdirSync(rawSpreadsDir, { recursive: true });
  }

  // Cover Image
  const coverPath = path.join(rawSpreadsDir, 'cover-source.jpg');
  const coverSvg = Buffer.from(createCoverSvg('Elena & Alexander', 'NOVEMBER 18, 2026'));
  await sharp(coverSvg).jpeg({ quality: 92 }).toFile(coverPath);

  // Double-Page Spreads
  for (let i = 1; i <= spreadCount; i++) {
    const themeIndex = (i - 1) % THEMES.length;
    const theme = THEMES[themeIndex];
    const spreadFilename = `spread-${String(i).padStart(3, '0')}.jpg`;
    const spreadPath = path.join(rawSpreadsDir, spreadFilename);

    const svgContent = Buffer.from(createSpreadSvg(i, spreadCount, theme, 'Elena & Alexander'));
    await sharp(svgContent).jpeg({ quality: 90 }).toFile(spreadPath);
  }

  const outputDir = path.join(process.cwd(), 'public', 'albums', 'wedding-demo');
  const manifest = await processAlbumSpreads({
    inputDir: rawSpreadsDir,
    outputDir,
    albumId: 'wedding-demo',
    title: 'Elena & Alexander',
    coupleNames: 'Elena & Alexander',
    eventDate: '2026-11-18',
    coverFile: coverPath,
  });

  return manifest;
}

if (process.argv[1] && process.argv[1].endsWith('generate-demo-album.js')) {
  const count = parseInt(process.argv[2] || '5', 10);
  generateDemoAlbum(count)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
