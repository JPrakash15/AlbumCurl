import React, { useState, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

/**
 * ZoomController
 * High-resolution inspection lightbox for examining intricate wedding photography details.
 */
export function ZoomController({
  isOpen,
  onClose,
  spread,
  basePath = '',
}) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (isOpen) {
      setScale(1);
      setPosition({ x: 0, y: 0 });
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !spread) return null;

  const resolveUrl = (relPath) => {
    if (!relPath) return '';
    if (relPath.startsWith('http') || relPath.startsWith('data:')) return relPath;
    return `${basePath}${relPath}`;
  };

  const spreadImgUrl = resolveUrl(
    spread.spreadPreview || spread.preview || spread.leftPage?.preview
  );

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.35, 3.5));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.35, 0.8));
  const handleReset = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e) => {
    if (scale <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = (e) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      handleZoomIn();
    } else {
      handleZoomOut();
    }
  };

  return (
    <div className="zoom-overlay" onClick={onClose}>
      {/* Top Floating Controls */}
      <div
        style={{
          position: 'absolute',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(20, 23, 28, 0.85)',
          backdropFilter: 'blur(12px)',
          padding: '6px 14px',
          borderRadius: '9999px',
          border: '1px solid var(--color-border)',
          zIndex: 110,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <span style={{ fontSize: '0.85rem', color: '#fff', marginRight: '8px' }}>
          {Math.round(scale * 100)}%
        </span>
        <button
          className="toolbar-btn"
          onClick={handleZoomIn}
          title="Zoom In"
          style={{ width: '32px', height: '32px' }}
        >
          <ZoomIn size={16} />
        </button>
        <button
          className="toolbar-btn"
          onClick={handleZoomOut}
          title="Zoom Out"
          style={{ width: '32px', height: '32px' }}
        >
          <ZoomOut size={16} />
        </button>
        <button
          className="toolbar-btn"
          onClick={handleReset}
          title="Reset View"
          style={{ width: '32px', height: '32px' }}
        >
          <RotateCcw size={15} />
        </button>
      </div>

      <button className="zoom-close-btn" onClick={onClose} aria-label="Close zoom inspection">
        <X size={20} />
      </button>

      <div
        className="zoom-image-container"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <img
          src={spreadImgUrl}
          alt="Full Spread High-Resolution"
          className="zoom-spread-img"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 0.15s ease-out',
            userSelect: 'none',
          }}
          draggable={false}
        />
      </div>
    </div>
  );
}
