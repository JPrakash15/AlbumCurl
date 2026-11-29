/**
 * Digital Wedding Album — Dynamic Dimensions & Unit Conversion Utility
 * Handles real-world photobook print dimensions across mm, cm, in, and px (at 300 DPI print standard).
 */

export const DPI = 300; // Standard professional photo print resolution

export const UNITS = [
  { id: 'in', label: 'Inches (in)' },
  { id: 'cm', label: 'Centimeters (cm)' },
  { id: 'mm', label: 'Millimeters (mm)' },
  { id: 'px', label: 'Pixels (px)' },
];

export const STANDARD_ALBUM_PRESETS = [
  {
    id: 'square-12x12',
    name: '12 × 12 in (Square)',
    unit: 'in',
    pageWidth: 12,
    pageHeight: 12,
    description: 'Classic luxury wedding square album (Spread: 24 × 12 in)',
  },
  {
    id: 'square-10x10',
    name: '10 × 10 in (Square)',
    unit: 'in',
    pageWidth: 10,
    pageHeight: 10,
    description: 'Standard square photobook (Spread: 20 × 10 in)',
  },
  {
    id: 'square-8x8',
    name: '8 × 8 in (Square)',
    unit: 'in',
    pageWidth: 8,
    pageHeight: 8,
    description: 'Compact square album (Spread: 16 × 8 in)',
  },
  {
    id: 'landscape-14x11',
    name: '14 × 11 in (Landscape)',
    unit: 'in',
    pageWidth: 14,
    pageHeight: 11,
    description: 'Large panoramic landscape (Spread: 28 × 11 in)',
  },
  {
    id: 'landscape-12x8',
    name: '12 × 8 in / 30 × 20 cm (Landscape)',
    unit: 'in',
    pageWidth: 12,
    pageHeight: 8,
    description: 'Wide panoramic landscape (Spread: 24 × 8 in)',
  },
  {
    id: 'portrait-8x12',
    name: '8 × 12 in / 20 × 30 cm (Portrait)',
    unit: 'in',
    pageWidth: 8,
    pageHeight: 12,
    description: 'Vertical editorial portrait album (Spread: 16 × 12 in)',
  },
  {
    id: 'portrait-8x10',
    name: '8 × 10 in (Portrait)',
    unit: 'in',
    pageWidth: 8,
    pageHeight: 10,
    description: 'Classic vertical album (Spread: 16 × 10 in)',
  },
  {
    id: 'custom',
    name: 'Custom Dimensions',
    unit: 'in',
    pageWidth: 12,
    pageHeight: 12,
    description: 'Auto-detected from photos or manually configured',
  },
];

/**
 * Convert value between units
 */
export function convertUnit(value, fromUnit, toUnit) {
  if (!value || fromUnit === toUnit) return value;

  // Convert fromUnit to inches first
  let inInches = value;
  if (fromUnit === 'cm') {
    inInches = value / 2.54;
  } else if (fromUnit === 'mm') {
    inInches = value / 25.4;
  } else if (fromUnit === 'px') {
    inInches = value / DPI;
  }

  // Convert inches to toUnit
  let result = inInches;
  if (toUnit === 'cm') {
    result = inInches * 2.54;
  } else if (toUnit === 'mm') {
    result = inInches * 25.4;
  } else if (toUnit === 'px') {
    result = Math.round(inInches * DPI);
  }

  return toUnit === 'px' ? Math.round(result) : parseFloat(result.toFixed(2));
}

/**
 * Auto-detect single page dimensions and aspect ratio from spread pixels
 */
export function detectDimensionsFromPixels(spreadWidth, spreadHeight, targetUnit = 'in') {
  if (!spreadWidth || !spreadHeight) {
    return {
      unit: targetUnit,
      pageWidth: 12,
      pageHeight: 12,
      spreadWidth: 24,
      spreadHeight: 12,
      aspectRatio: 1.0,
      spreadAspectRatio: 2.0,
    };
  }

  const singlePagePxW = Math.round(spreadWidth / 2);
  const singlePagePxH = spreadHeight;
  const singlePageAspectRatio = singlePagePxW / singlePagePxH;
  const spreadAspectRatio = spreadWidth / spreadHeight;

  // Convert to target unit
  const pageWidth = convertUnit(singlePagePxW, 'px', targetUnit);
  const pageHeight = convertUnit(singlePagePxH, 'px', targetUnit);
  const spreadW = convertUnit(spreadWidth, 'px', targetUnit);
  const spreadH = convertUnit(spreadHeight, 'px', targetUnit);

  return {
    unit: targetUnit,
    pageWidth,
    pageHeight,
    spreadWidth: spreadW,
    spreadHeight: spreadH,
    aspectRatio: singlePageAspectRatio,
    spreadAspectRatio,
  };
}

/**
 * Compute optimal StPageFlip rendering dimensions dynamically based on aspect ratio
 */
export function computePageFlipDimensions(aspectRatio = 0.75) {
  // aspectRatio is Single Page Width / Single Page Height
  const ratio = Math.max(0.4, Math.min(2.5, aspectRatio || 0.75));

  let baseWidth = 540;
  let baseHeight = 720;

  if (ratio >= 1.0) {
    // Square or Landscape Page (e.g. 12x12 square -> ratio = 1.0; or 14x11 landscape page -> ratio = 1.27)
    baseWidth = Math.min(680, Math.round(620 * Math.sqrt(ratio)));
    baseHeight = Math.round(baseWidth / ratio);
  } else {
    // Portrait Page (e.g. 8x12 portrait -> ratio = 0.66)
    baseHeight = Math.min(780, Math.round(720 / Math.sqrt(ratio)));
    baseWidth = Math.round(baseHeight * ratio);
  }

  return {
    width: baseWidth,
    height: baseHeight,
    minWidth: Math.round(baseWidth * 0.5),
    maxWidth: Math.round(baseWidth * 1.6),
    minHeight: Math.round(baseHeight * 0.5),
    maxHeight: Math.round(baseHeight * 1.6),
  };
}
