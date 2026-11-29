import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

/**
 * BookRenderer
 * Renders the physical photobook pages:
 * 1. Hardcover Front (stamped foil cover)
 * 2. Left and Right page pairs for each interior double-page spread
 * 3. Hardcover Back
 * Includes lazy loading, spine creases, and paper textures.
 */
export function BookRenderer({
  manifest,
  spreadManager,
  currentPageIndex,
  basePath = '',
  onOpenBook,
}) {
  const { title, coupleNames, eventDate, cover, spreads = [] } = manifest || {};
  const [loadedImages, setLoadedImages] = useState(new Set());

  const handleImageLoad = (key) => {
    setLoadedImages((prev) => new Set(prev).add(key));
  };

  const resolveUrl = (relPath) => {
    if (!relPath) return '';
    if (relPath.startsWith('http') || relPath.startsWith('data:')) return relPath;
    return `${basePath}${relPath}`;
  };

  return (
    <>
      {/* ========================================================
          PAGE 0: LUXURY FRONT HARDCOVER (data-density="hard")
          ======================================================== */}
      <div className="st-page-item book-page hard-cover hard-cover--front" data-density="hard">
        <div
          className="page-image-wrapper"
          style={{
            background: 'linear-gradient(145deg, #221c18 0%, #110e0c 100%)',
            cursor: 'pointer',
          }}
          onClick={onOpenBook}
          title="Click or drag to open album"
        >
          {cover ? (
            <img
              src={resolveUrl(cover)}
              alt="Album Cover"
              className="page-image loaded"
              style={{ objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '40px',
                textAlign: 'center',
                height: '100%',
              }}
            >
              <div
                style={{
                  width: '90px',
                  height: '90px',
                  border: '2px solid rgba(203,178,121,0.6)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-gold)',
                  marginBottom: '24px',
                }}
              >
                <BookOpen size={44} strokeWidth={1.5} />
              </div>
              <h1 className="editorial-title" style={{ fontSize: '1.8rem', color: '#fff', marginBottom: '8px' }}>
                {coupleNames || 'Elena & Alexander'}
              </h1>
              <p className="editorial-subtitle" style={{ fontSize: '1.1rem', color: 'var(--color-gold)' }}>
                {title || 'Our Wedding Album'}
              </p>
              <span style={{ fontSize: '0.85rem', color: '#888', marginTop: '16px', letterSpacing: '0.2em' }}>
                {eventDate || 'NOVEMBER 18, 2026'}
              </span>
            </div>
          )}

          {/* Golden corner peel indicator */}
          <div className="corner-curl-hint" />
        </div>
      </div>

      {/* ========================================================
          INTERIOR SPREADS: LEFT & RIGHT FACING PAGES
          ======================================================== */}
      {spreads.map((spread) => {
        const leftPageNum = spread.pageStart || (spread.sequence * 2 - 1);
        const rightPageNum = spread.pageEnd || (spread.sequence * 2);

        // Check windowing via SpreadManager for lazy performance
        const shouldLoadLeft = spreadManager
          ? spreadManager.isPageInActiveWindow(leftPageNum, currentPageIndex)
          : true;
        const shouldLoadRight = spreadManager
          ? spreadManager.isPageInActiveWindow(rightPageNum, currentPageIndex)
          : true;

        const leftKey = `left-${spread.id}`;
        const rightKey = `right-${spread.id}`;

        const leftImgUrl = resolveUrl(spread.leftPage?.preview || spread.spreadPreview);
        const rightImgUrl = resolveUrl(spread.rightPage?.preview || spread.spreadPreview);

        return (
          <React.Fragment key={spread.id}>
            {/* LEFT PAGE */}
            <div className="st-page-item book-page page-left" data-page={leftPageNum}>
              <div className="page-image-wrapper">
                {shouldLoadLeft ? (
                  <>
                    <img
                      src={leftImgUrl}
                      alt={`Page ${leftPageNum}`}
                      className={`page-image ${loadedImages.has(leftKey) ? 'loaded' : 'loading'}`}
                      onLoad={() => handleImageLoad(leftKey)}
                      loading="lazy"
                    />
                    {!loadedImages.has(leftKey) && (
                      <div className="page-skeleton">
                        <div className="page-spinner" />
                        <span style={{ fontSize: '0.75rem', letterSpacing: '0.1em' }}>
                          Page {leftPageNum}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="page-skeleton">
                    <span style={{ fontSize: '0.75rem', letterSpacing: '0.1em' }}>
                      Page {leftPageNum}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT PAGE */}
            <div className="st-page-item book-page page-right" data-page={rightPageNum}>
              <div className="page-image-wrapper">
                {shouldLoadRight ? (
                  <>
                    <img
                      src={rightImgUrl}
                      alt={`Page ${rightPageNum}`}
                      className={`page-image ${loadedImages.has(rightKey) ? 'loaded' : 'loading'}`}
                      onLoad={() => handleImageLoad(rightKey)}
                      loading="lazy"
                    />
                    {!loadedImages.has(rightKey) && (
                      <div className="page-skeleton">
                        <div className="page-spinner" />
                        <span style={{ fontSize: '0.75rem', letterSpacing: '0.1em' }}>
                          Page {rightPageNum}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="page-skeleton">
                    <span style={{ fontSize: '0.75rem', letterSpacing: '0.1em' }}>
                      Page {rightPageNum}
                    </span>
                  </div>
                )}

                {/* Subtle curl hint on active right page */}
                <div className="corner-curl-hint" />
              </div>
            </div>
          </React.Fragment>
        );
      })}

      {/* ========================================================
          BACK HARDCOVER (data-density="hard")
          ======================================================== */}
      <div className="st-page-item book-page hard-cover hard-cover--back" data-density="hard">
        <div
          className="page-image-wrapper"
          style={{
            background: 'linear-gradient(145deg, #120e0c 0%, #201a16 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '60px',
              height: '60px',
              border: '1px solid rgba(203,178,121,0.4)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-gold)',
              marginBottom: '20px',
            }}
          >
            <span className="font-serif" style={{ fontSize: '1.2rem' }}>
              ✦
            </span>
          </div>
          <p className="editorial-title" style={{ fontSize: '1rem', color: 'var(--color-gold)', letterSpacing: '0.2em' }}>
            {coupleNames || 'Elena & Alexander'}
          </p>
          <p style={{ fontSize: '0.8rem', color: '#777', marginTop: '8px', letterSpacing: '0.15em' }}>
            BESPOKE WEDDING ALBUM EDITION
          </p>
        </div>
      </div>
    </>
  );
}
