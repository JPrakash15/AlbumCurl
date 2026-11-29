import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import pageFlipPkg from 'page-flip';

const PageFlip = pageFlipPkg.PageFlip || pageFlipPkg;

/**
 * PageFlipReader
 * Low-level wrapper around StPageFlip library.
 * Provides realistic 3D paper curl, natural shadows, mouse drag and touch gestures.
 */
export const PageFlipReader = forwardRef(function PageFlipReader(
  {
    children,
    onFlip,
    onChangeState,
    onChangeOrientation,
    width = 540,
    height = 720,
    minWidth = 320,
    maxWidth = 1000,
    minHeight = 440,
    maxHeight = 1350,
  },
  ref
) {
  const containerRef = useRef(null);
  const pageFlipInstanceRef = useRef(null);
  const isInitializedRef = useRef(false);

  // Initialize PageFlip instance
  const initPageFlip = () => {
    if (!containerRef.current) return;

    // Destroy existing instance if any
    if (pageFlipInstanceRef.current) {
      try {
        pageFlipInstanceRef.current.destroy();
      } catch (e) {
        console.debug('Error destroying pageFlip instance:', e);
      }
      pageFlipInstanceRef.current = null;
    }

    try {
      const pageFlip = new PageFlip(containerRef.current, {
        width,
        height,
        size: 'stretch',
        minWidth,
        maxWidth,
        minHeight,
        maxHeight,
        maxShadowOpacity: 0.6,
        showCover: true,
        mobileScrollSupport: false,
        swipeDistance: 25,
        flippingTime: 700,
        usePortrait: true,
        startPage: 0,
        drawShadow: true,
        autoSize: true,
        useMouseEvents: true,
        clickEventForward: true,
      });

      // Load children page elements
      const pageElements = containerRef.current.querySelectorAll('.st-page-item');
      if (pageElements.length > 0) {
        pageFlip.loadFromHTML(pageElements);
      }

      // Event Listeners
      pageFlip.on('flip', (e) => {
        if (onFlip) onFlip(e.data);
      });

      pageFlip.on('changeState', (e) => {
        if (onChangeState) onChangeState(e.data);
      });

      pageFlip.on('changeOrientation', (e) => {
        if (onChangeOrientation) onChangeOrientation(e.data);
      });

      pageFlipInstanceRef.current = pageFlip;
      isInitializedRef.current = true;
    } catch (err) {
      console.error('Failed to initialize PageFlip:', err);
    }
  };

  useEffect(() => {
    // Initial mount and dynamic dimension changes
    const timer = setTimeout(() => {
      initPageFlip();
    }, 50);

    return () => {
      clearTimeout(timer);
      if (pageFlipInstanceRef.current) {
        try {
          pageFlipInstanceRef.current.destroy();
        } catch (e) {
          // ignore
        }
        pageFlipInstanceRef.current = null;
      }
    };
  }, [width, height]);

  // Expose imperative controls to parent
  useImperativeHandle(ref, () => ({
    flipNext: () => {
      if (pageFlipInstanceRef.current) {
        pageFlipInstanceRef.current.flipNext();
      }
    },
    flipPrev: () => {
      if (pageFlipInstanceRef.current) {
        pageFlipInstanceRef.current.flipPrev();
      }
    },
    turnToPage: (pageIndex) => {
      if (pageFlipInstanceRef.current) {
        pageFlipInstanceRef.current.turnToPage(pageIndex);
      }
    },
    getCurrentPageIndex: () => {
      return pageFlipInstanceRef.current
        ? pageFlipInstanceRef.current.getCurrentPageIndex()
        : 0;
    },
    getPageCount: () => {
      return pageFlipInstanceRef.current
        ? pageFlipInstanceRef.current.getPageCount()
        : 0;
    },
    getOrientation: () => {
      return pageFlipInstanceRef.current
        ? pageFlipInstanceRef.current.getOrientation()
        : 'landscape';
    },
    reload: () => {
      initPageFlip();
    },
  }));

  return (
    <div className="book-container" ref={containerRef}>
      {children}
    </div>
  );
});
