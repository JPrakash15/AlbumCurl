import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.js?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

/**
 * Extracts each page of a PDF into high-resolution image data URLs.
 * @param {File} file - The uploaded PDF file
 * @param {Function} [onProgress] - Optional progress callback ({ current, total })
 * @returns {Promise<Array<{ pageNum: number, dataUrl: string, width: number, height: number, name: string }>>}
 */
export async function extractPagesFromPdf(file, onProgress) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const numPages = pdf.numPages;

  const pages = [];

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const unscaledViewport = page.getViewport({ scale: 1.0 });

    // Target a crisp high-res width (e.g. ~1400-1800px per page)
    const targetWidth = 1600;
    const scale = Math.max(1.5, targetWidth / unscaledViewport.width);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');

    await page.render({
      canvasContext: ctx,
      viewport,
    }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

    pages.push({
      pageNum: i,
      dataUrl,
      width: canvas.width,
      height: canvas.height,
      name: `${file.name.replace(/\.pdf$/i, '')} - Page ${i}`,
    });

    if (onProgress) {
      onProgress({ current: i, total: numPages });
    }
  }

  return pages;
}
