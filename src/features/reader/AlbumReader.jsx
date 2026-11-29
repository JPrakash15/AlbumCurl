import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Smartphone,
  X,
  Share2,
  Copy,
  Check,
  Download,
  AlertCircle,
  Loader2,
  BookOpen,
} from 'lucide-react';
import { fetchAlbumManifest, getPublicAlbumUrl } from '../../services/albumStorage';
import { soundEffects } from '../../services/soundEffects';
import { generateQrPngDataUrl, generateQrSvgString, downloadQrCode } from '../../utils/qrGenerator';
import { SpreadManager } from './SpreadManager';
import { PageFlipReader } from './PageFlipReader';
import { BookRenderer } from './BookRenderer';
import { ReaderControls } from './ReaderControls';
import { ZoomController } from './ZoomController';
import { computePageFlipDimensions } from '../../utils/dimensionCalculator';

export function AlbumReader({ albumIdOverride }) {
  const { id: paramAlbumId } = useParams();
  const albumId = albumIdOverride || paramAlbumId || 'wedding-demo';
  const navigate = useNavigate();

  const [manifest, setManifest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isFilmstripOpen, setIsFilmstripOpen] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [showPortraitNotice, setShowPortraitNotice] = useState(true);

  // QR state
  const [qrPngUrl, setQrPngUrl] = useState('');
  const [qrSvgString, setQrSvgString] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const readerRef = useRef(null);
  const viewportRef = useRef(null);

  // Spread Manager for windowing & memory cleanup
  const spreadManager = useMemo(() => {
    return manifest ? new SpreadManager(manifest) : null;
  }, [manifest]);

  // Dynamic PageFlip dimensions based on real album aspect ratio
  const flipDimensions = useMemo(() => {
    let ratio = manifest?.dimensions?.aspectRatio;
    if (!ratio && manifest?.spreads?.[0]?.originalDimensions) {
      const { width, height } = manifest.spreads[0].originalDimensions;
      if (width && height) {
        ratio = (width / 2) / height;
      }
    }
    if (!ratio && manifest?.aspectRatio) {
      ratio = manifest.aspectRatio > 1.2 ? manifest.aspectRatio / 2 : manifest.aspectRatio;
    }
    return computePageFlipDimensions(ratio || 1.0);
  }, [manifest]);

  // Determine base path for assets
  const basePath = useMemo(() => {
    // If it's the static demo album, assets are in ./albums/wedding-demo/
    if (albumId === 'wedding-demo') {
      return './albums/wedding-demo/';
    }
    return `./albums/${albumId}/`;
  }, [albumId]);

  // Load Album Manifest
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    fetchAlbumManifest(albumId)
      .then((data) => {
        if (!isMounted) return;
        setManifest(data);
        setLoading(false);

        // Generate QR code for this album
        const publicUrl = getPublicAlbumUrl(albumId);
        generateQrPngDataUrl(publicUrl, 500).then(setQrPngUrl);
        generateQrSvgString(publicUrl).then(setQrSvgString);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Failed to load album:', err);
        setError(err.message || 'Unable to load album.');
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [albumId]);

  // Screen orientation tracking
  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 800;
      setIsPortrait(portrait);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  // Preload adjacent spreads when page changes
  useEffect(() => {
    if (spreadManager) {
      spreadManager.preloadAdjacentSpreads(currentPageIndex, basePath);
    }
  }, [currentPageIndex, spreadManager, basePath]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept when modal is open
      if (isZoomOpen || isQrModalOpen) return;

      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZoomOpen, isQrModalOpen]);

  // Navigation handlers
  const handleNextPage = () => {
    if (readerRef.current) {
      readerRef.current.flipNext();
    }
  };

  const handlePrevPage = () => {
    if (readerRef.current) {
      readerRef.current.flipPrev();
    }
  };

  const handleTurnToSpread = (spreadIndex) => {
    if (readerRef.current) {
      // Spread 1 is pages 1 & 2
      const targetPage = spreadIndex * 2 - 1;
      readerRef.current.turnToPage(targetPage);
    }
  };

  const handleTurnToPage = (pageIndex) => {
    if (readerRef.current) {
      readerRef.current.turnToPage(pageIndex);
    }
  };

  const handlePageFlip = (pageIndex) => {
    setCurrentPageIndex(pageIndex);
    soundEffects.playPageTurn();
  };

  const toggleSound = () => {
    const nextState = soundEffects.toggleSound();
    setIsSoundEnabled(nextState);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      viewportRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const handleCopyUrl = () => {
    const url = getPublicAlbumUrl(albumId);
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  // Get active spread for Zoom inspector
  const activeSpreadData = useMemo(() => {
    if (!manifest || !manifest.spreads) return null;
    if (currentPageIndex === 0) {
      return { spreadPreview: manifest.cover || 'cover.webp' };
    }
    const currentSpreadNum = Math.ceil(currentPageIndex / 2);
    return manifest.spreads[currentSpreadNum - 1] || manifest.spreads[0];
  }, [manifest, currentPageIndex]);

  // Loading State
  if (loading) {
    return (
      <div className="reader-viewport" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div className="page-spinner" style={{ width: '40px', height: '40px' }} />
          <p className="editorial-subtitle" style={{ color: 'var(--color-gold)', fontSize: '1.1rem' }}>
            Preparing your wedding album...
          </p>
        </div>
      </div>
    );
  }

  // Error State
  if (error || !manifest) {
    return (
      <div className="reader-viewport" style={{ alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div
          style={{
            maxWidth: '440px',
            textAlign: 'center',
            background: 'var(--color-bg-card)',
            padding: '36px',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
          }}
        >
          <div style={{ color: 'var(--color-gold)', marginBottom: '16px' }}>
            <AlertCircle size={48} strokeWidth={1.5} />
          </div>
          <h2 className="editorial-title" style={{ fontSize: '1.4rem', marginBottom: '8px' }}>
            Album Not Found
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
            {error || `The wedding album "${albumId}" could not be located.`}
          </p>
          <button className="btn-primary" onClick={() => navigate('/admin')}>
            Go to Studio Admin
          </button>
        </div>
      </div>
    );
  }

  const totalPages = (manifest.spreads?.length || 0) * 2;
  const totalSpreads = manifest.spreads?.length || 0;

  if (totalSpreads === 0) {
    return (
      <div className="reader-viewport" style={{ alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div
          style={{
            maxWidth: '440px',
            textAlign: 'center',
            background: 'var(--color-bg-card)',
            padding: '36px',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
          }}
        >
          <div style={{ color: 'var(--color-gold)', marginBottom: '16px' }}>
            <BookOpen size={48} strokeWidth={1.5} />
          </div>
          <h2 className="editorial-title" style={{ fontSize: '1.4rem', marginBottom: '8px' }}>
            {manifest.title || 'Wedding Album'}
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', marginBottom: '24px' }}>
            No photos have been added to this album yet.
          </p>
          <button className="btn-primary" onClick={() => navigate(`/admin/albums/${albumId}`)}>
            Open Album Editor
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="reader-viewport" ref={viewportRef}>
      {/* Top Header Overlay */}
      <header className="reader-header">
        <div className="reader-brand">
          <button
            className="reader-back-btn"
            onClick={() => navigate('/admin')}
            title="Studio Portal"
          >
            <ChevronLeft size={16} />
            <span>Studio</span>
          </button>
          <span className="reader-album-title">{manifest.title || 'Wedding Album'}</span>
        </div>

        <div className="reader-quick-actions">
          <button
            className="reader-back-btn"
            onClick={() => setIsQrModalOpen(true)}
            title="Scan on Mobile"
          >
            <Share2 size={15} />
            <span>Share &amp; QR</span>
          </button>
        </div>
      </header>

      {/* Mobile Portrait Hint Banner */}
      {isPortrait && showPortraitNotice && (
        <div className="orientation-banner">
          <Smartphone size={18} className="orientation-icon" />
          <span>Rotate phone for 2-page view</span>
          <button
            className="orientation-close"
            onClick={() => setShowPortraitNotice(false)}
            aria-label="Dismiss banner"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Photobook Stage */}
      <main className="book-stage">
        <PageFlipReader
          ref={readerRef}
          onFlip={handlePageFlip}
          width={flipDimensions.width}
          height={flipDimensions.height}
          minWidth={flipDimensions.minWidth}
          maxWidth={flipDimensions.maxWidth}
          minHeight={flipDimensions.minHeight}
          maxHeight={flipDimensions.maxHeight}
        >
          <BookRenderer
            manifest={manifest}
            spreadManager={spreadManager}
            currentPageIndex={currentPageIndex}
            basePath={basePath}
            onOpenBook={handleNextPage}
          />
        </PageFlipReader>
      </main>

      {/* Navigation Controls & Filmstrip */}
      <ReaderControls
        currentPageIndex={currentPageIndex}
        totalPages={totalPages}
        totalSpreads={totalSpreads}
        spreadManager={spreadManager}
        isFilmstripOpen={isFilmstripOpen}
        onToggleFilmstrip={() => setIsFilmstripOpen((prev) => !prev)}
        isSoundEnabled={isSoundEnabled}
        onToggleSound={toggleSound}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        onOpenZoom={() => setIsZoomOpen(true)}
        onOpenQrModal={() => setIsQrModalOpen(true)}
        onPrevPage={handlePrevPage}
        onNextPage={handleNextPage}
        onTurnToSpread={handleTurnToSpread}
        onTurnToPage={handleTurnToPage}
        manifest={manifest}
        basePath={basePath}
      />

      {/* Zoom Lightbox */}
      <ZoomController
        isOpen={isZoomOpen}
        onClose={() => setIsZoomOpen(false)}
        spread={activeSpreadData}
        basePath={basePath}
      />

      {/* Share & QR Code Modal */}
      {isQrModalOpen && (
        <div className="modal-overlay" onClick={() => setIsQrModalOpen(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Share Album</h3>
              <button
                className="filmstrip-close"
                onClick={() => setIsQrModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body qr-modal-container">
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
                Scan with phone camera to open
              </p>

              {qrPngUrl && (
                <div className="qr-code-box">
                  <img
                    src={qrPngUrl}
                    alt="Album QR Code"
                    style={{ width: '220px', height: '220px', display: 'block' }}
                  />
                </div>
              )}

              <div className="qr-url-box">
                <span className="qr-url-text">{getPublicAlbumUrl(albumId)}</span>
                <button
                  className="btn-secondary"
                  onClick={handleCopyUrl}
                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                >
                  {copiedUrl ? <Check size={14} color="var(--color-success)" /> : <Copy size={14} />}
                  <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="qr-actions-row">
                <button
                  className="btn-secondary"
                  onClick={() => downloadQrCode(qrPngUrl, `${albumId}-qr.png`, 'png')}
                >
                  <Download size={15} />
                  <span>Download PNG</span>
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => downloadQrCode(qrSvgString, `${albumId}-qr.svg`, 'svg')}
                >
                  <Download size={15} />
                  <span>Download SVG</span>
                </button>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-primary" onClick={() => setIsQrModalOpen(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
