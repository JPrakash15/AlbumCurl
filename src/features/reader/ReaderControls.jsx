import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  ZoomIn,
  LayoutGrid,
  QrCode,
  X,
} from 'lucide-react';

/**
 * ReaderControls
 * Floating glassmorphic bottom toolbar, floating edge navigation buttons,
 * and expandable filmstrip thumbnail scrubber drawer.
 */
export function ReaderControls({
  currentPageIndex,
  totalPages,
  totalSpreads,
  spreadManager,
  isFilmstripOpen,
  onToggleFilmstrip,
  isSoundEnabled,
  onToggleSound,
  isFullscreen,
  onToggleFullscreen,
  onOpenZoom,
  onOpenQrModal,
  onPrevPage,
  onNextPage,
  onTurnToSpread,
  onTurnToPage,
  manifest,
  basePath = '',
}) {
  const currentSpread = spreadManager
    ? spreadManager.getSpreadForPage(currentPageIndex)
    : { label: `Page ${currentPageIndex}` };

  const isAtStart = currentPageIndex === 0;
  const isAtEnd = currentPageIndex >= totalPages;

  const resolveThumbUrl = (relPath) => {
    if (!relPath) return '';
    if (relPath.startsWith('http') || relPath.startsWith('data:')) return relPath;
    return `${basePath}${relPath}`;
  };

  return (
    <>
      {/* Floating Edge Navigation Arrows */}
      <button
        className="nav-arrow nav-arrow--prev"
        onClick={onPrevPage}
        disabled={isAtStart}
        aria-label="Previous Page"
        title="Previous Page (Left Arrow)"
      >
        <ChevronLeft size={24} />
      </button>

      <button
        className="nav-arrow nav-arrow--next"
        onClick={onNextPage}
        disabled={isAtEnd}
        aria-label="Next Page"
        title="Next Page (Right Arrow)"
      >
        <ChevronRight size={24} />
      </button>

      {/* Floating Glassmorphic Bottom Toolbar */}
      <nav className="reader-toolbar" aria-label="Book navigation controls">
        <button
          className="toolbar-btn"
          onClick={() => onTurnToPage(0)}
          disabled={isAtStart}
          title="Cover"
        >
          <SkipBack size={17} />
        </button>

        <button
          className="toolbar-btn"
          onClick={onPrevPage}
          disabled={isAtStart}
          title="Previous Page"
        >
          <ChevronLeft size={19} />
        </button>

        <div className="toolbar-page-counter">
          {currentSpread.label || `Page ${currentPageIndex}`}
        </div>

        <button
          className="toolbar-btn"
          onClick={onNextPage}
          disabled={isAtEnd}
          title="Next Page"
        >
          <ChevronRight size={19} />
        </button>

        <button
          className="toolbar-btn"
          onClick={() => onTurnToPage(totalPages)}
          disabled={isAtEnd}
          title="End of Book"
        >
          <SkipForward size={17} />
        </button>

        <div className="toolbar-divider" />

        {/* Thumbnail Filmstrip Scrubber Toggle */}
        <button
          className={`toolbar-btn ${isFilmstripOpen ? 'active' : ''}`}
          onClick={onToggleFilmstrip}
          title="Thumbnail Overview"
        >
          <LayoutGrid size={18} />
        </button>

        {/* Inspection Zoom */}
        <button className="toolbar-btn" onClick={onOpenZoom} title="Inspect Full Spread">
          <ZoomIn size={18} />
        </button>

        {/* Paper Rustle Sound Toggle */}
        <button
          className={`toolbar-btn ${isSoundEnabled ? 'active' : ''}`}
          onClick={onToggleSound}
          title={isSoundEnabled ? 'Mute page turn sound' : 'Enable page turn sound'}
        >
          {isSoundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>

        {/* QR Code Share Modal */}
        <button className="toolbar-btn" onClick={onOpenQrModal} title="Share Album & QR Code">
          <QrCode size={18} />
        </button>

        {/* Fullscreen Toggle */}
        <button className="toolbar-btn" onClick={onToggleFullscreen} title="Toggle Fullscreen">
          {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </nav>

      {/* Expandable Filmstrip Thumbnail Scrubber Drawer */}
      {isFilmstripOpen && (
        <div className="filmstrip-drawer">
          <div className="filmstrip-header">
            <span className="filmstrip-title">Album Spreads ({totalSpreads} Spreads)</span>
            <button
              className="filmstrip-close"
              onClick={onToggleFilmstrip}
              aria-label="Close overview"
            >
              <X size={16} />
            </button>
          </div>

          <div className="filmstrip-track">
            {/* Cover Thumbnail */}
            <button
              className={`filmstrip-item ${currentPageIndex === 0 ? 'active' : ''}`}
              onClick={() => onTurnToPage(0)}
            >
              <div className="filmstrip-thumb-box">
                {manifest?.coverThumbnail || manifest?.cover ? (
                  <img
                    src={resolveThumbUrl(manifest.coverThumbnail || manifest.cover)}
                    alt="Cover"
                  />
                ) : (
                  <div
                    style={{
                      height: '100%',
                      background: '#1a1816',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--color-gold)',
                      fontSize: '0.65rem',
                    }}
                  >
                    COVER
                  </div>
                )}
              </div>
              <span className="filmstrip-label">Cover</span>
            </button>

            {/* Interior Spread Thumbnails */}
            {manifest?.spreads?.map((spread, idx) => {
              const spreadPageStart = spread.pageStart || idx * 2 + 1;
              const isActive =
                currentPageIndex >= spreadPageStart && currentPageIndex <= spreadPageStart + 1;

              const thumbUrl = resolveThumbUrl(
                spread.spreadThumbnail || spread.thumbnail || spread.spreadPreview
              );

              return (
                <button
                  key={spread.id}
                  className={`filmstrip-item ${isActive ? 'active' : ''}`}
                  onClick={() => onTurnToSpread(idx + 1)}
                >
                  <div className="filmstrip-thumb-box">
                    <img src={thumbUrl} alt={`Spread ${idx + 1}`} loading="lazy" />
                  </div>
                  <span className="filmstrip-label">Spread {idx + 1}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
