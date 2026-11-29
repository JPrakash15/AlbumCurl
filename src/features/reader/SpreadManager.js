/**
 * SpreadManager
 * Handles mapping between spreads and individual pages,
 * computes active rendering windows for 100+ spread scalability,
 * and manages adjacent image preloading.
 */

export class SpreadManager {
  constructor(manifest) {
    this.manifest = manifest || {};
    this.spreads = manifest?.spreads || [];
    this.totalSpreads = this.spreads.length;
    this.totalPages = this.totalSpreads * 2;
    this.preloadedUrls = new Set();
  }

  updateManifest(manifest) {
    this.manifest = manifest || {};
    this.spreads = manifest?.spreads || [];
    this.totalSpreads = this.spreads.length;
    this.totalPages = this.totalSpreads * 2;
  }

  /**
   * Maps PageFlip page index to Spread information.
   * Page 0: Front Cover
   * Page 1: Spread 1 Left
   * Page 2: Spread 1 Right
   * ...
   * Page 2k-1: Spread k Left
   * Page 2k: Spread k Right
   * Page 2N+1: Back Cover
   */
  getSpreadForPage(pageIndex) {
    if (pageIndex === 0) {
      return { type: 'cover', spreadIndex: 0, label: 'Front Cover' };
    }
    if (pageIndex > this.totalPages) {
      return { type: 'backCover', spreadIndex: this.totalSpreads + 1, label: 'Back Cover' };
    }

    const spreadIndex = Math.ceil(pageIndex / 2);
    const spread = this.spreads[spreadIndex - 1];
    const isLeftPage = pageIndex % 2 === 1;

    return {
      type: 'interior',
      spreadIndex,
      spread,
      isLeftPage,
      pageNumber: pageIndex,
      label: `Pages ${spread?.pageStart || pageIndex}–${spread?.pageEnd || pageIndex + 1}`,
    };
  }

  /**
   * Determine if a page is inside the active rendering window.
   * Current spread + previous spread + next 2 spreads are loaded at full resolution.
   * All other spreads stay unloaded to keep memory footprint minimal.
   */
  isPageInActiveWindow(pageIndex, currentPageIndex, windowRadius = 2) {
    // Covers are always loaded
    if (pageIndex === 0 || pageIndex > this.totalPages) {
      return true;
    }

    const currentSpread = Math.max(1, Math.ceil(currentPageIndex / 2));
    const targetSpread = Math.ceil(pageIndex / 2);

    // Preload window: [currentSpread - 1, currentSpread + 2]
    return targetSpread >= currentSpread - 1 && targetSpread <= currentSpread + windowRadius;
  }

  /**
   * Preload high-res WebP images for upcoming spreads in the background
   */
  preloadAdjacentSpreads(currentPageIndex, basePath = '') {
    const currentSpread = Math.max(1, Math.ceil(currentPageIndex / 2));
    const targetSpreads = [
      currentSpread - 1,
      currentSpread,
      currentSpread + 1,
      currentSpread + 2,
    ].filter((s) => s >= 1 && s <= this.totalSpreads);

    targetSpreads.forEach((sIndex) => {
      const spread = this.spreads[sIndex - 1];
      if (!spread) return;

      const urlsToPreload = [
        spread.leftPage?.preview,
        spread.rightPage?.preview,
        spread.spreadPreview,
      ].filter(Boolean);

      urlsToPreload.forEach((relUrl) => {
        const fullUrl = relUrl.startsWith('http') || relUrl.startsWith('data:')
          ? relUrl
          : `${basePath}${relUrl}`;

        if (!this.preloadedUrls.has(fullUrl)) {
          this.preloadedUrls.add(fullUrl);
          const img = new Image();
          img.src = fullUrl;
        }
      });
    });
  }
}
