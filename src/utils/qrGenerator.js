import QRCode from 'qrcode';

/**
 * QR Code Generator Utilities for Digital Wedding Album
 * Supports PNG high-res download and SVG vector export for physical print materials.
 */

export async function generateQrPngDataUrl(text, size = 600) {
  try {
    const dataUrl = await QRCode.toDataURL(text, {
      width: size,
      margin: 2,
      color: {
        dark: '#14171c', // Premium dark slate
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H', // High error correction for reliable camera scanning
    });
    return dataUrl;
  } catch (err) {
    console.error('Failed to generate QR PNG:', err);
    throw err;
  }
}

export async function generateQrSvgString(text) {
  try {
    const svgString = await QRCode.toString(text, {
      type: 'svg',
      margin: 2,
      color: {
        dark: '#14171c',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    });
    return svgString;
  } catch (err) {
    console.error('Failed to generate QR SVG:', err);
    throw err;
  }
}

export function downloadQrCode(dataUrlOrSvg, filename, type = 'png') {
  const element = document.createElement('a');
  if (type === 'svg') {
    const blob = new Blob([dataUrlOrSvg], { type: 'image/svg+xml;charset=utf-8' });
    element.href = URL.createObjectURL(blob);
  } else {
    element.href = dataUrlOrSvg;
  }
  element.download = filename;
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
}
