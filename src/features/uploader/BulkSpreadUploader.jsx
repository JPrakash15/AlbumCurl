import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle, AlertTriangle, Loader2, FileText } from 'lucide-react';
import { detectDimensionsFromPixels } from '../../utils/dimensionCalculator';
import { extractPagesFromPdf } from '../../utils/pdfExtractor';

/**
 * BulkSpreadUploader
 * Supports:
 * 1. Double Spreads: 1 wide panoramic image -> auto-split into Left & Right pages.
 * 2. Single Pages: Individual photos -> paired 2-by-2 into facing Left & Right pages.
 * Optimized with client-side scaling to ensure rapid upload and zero-lag 3D page curl.
 */
export function BulkSpreadUploader({ onSpreadsAdded, existingCount = 0 }) {
  const [uploadMode, setUploadMode] = useState('single'); // 'single' | 'spread'
  const [isDragging, setIsDragging] = useState(false);
  const [processingQueue, setProcessingQueue] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const processFiles = async (files) => {
    const rawValidFiles = files.filter((f) => /\.(jpe?g|png|webp|pdf)$/i.test(f.name));
    if (rawValidFiles.length === 0) {
      alert('Please upload JPEG, PNG, WebP, or PDF files.');
      return;
    }

    setIsProcessing(true);

    // If PDF files are present, extract their pages into high-res images first
    const extractedFiles = [];
    for (const f of rawValidFiles) {
      if (/\.pdf$/i.test(f.name)) {
        setProcessingQueue((prev) => [
          ...prev,
          { name: `Extracting pages from ${f.name}...`, status: 'processing' },
        ]);
        try {
          const pdfPages = await extractPagesFromPdf(f);
          extractedFiles.push(...pdfPages);
        } catch (err) {
          console.error('Failed to parse PDF:', err);
          alert(`Could not parse ${f.name}: ${err.message}`);
        }
      } else {
        extractedFiles.push(f);
      }
    }

    if (extractedFiles.length === 0) {
      setIsProcessing(false);
      return;
    }

    const validFiles = extractedFiles;
    validFiles.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );

    setProcessingQueue(
      validFiles.map((file) => ({
        name: file.name,
        size: file.size,
        status: 'pending',
      }))
    );

    const newSpreads = [];

    if (uploadMode === 'spread') {
      // 1 WIDE IMAGE = 1 SPREAD (Auto-split Left & Right)
      let currentSeq = existingCount;
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        setProcessingQueue((prev) =>
          prev.map((item, idx) => (idx === i ? { ...item, status: 'processing' } : item))
        );

        try {
          currentSeq++;
          const spreadData = await processWideSpreadFile(file, currentSeq);
          newSpreads.push(spreadData);
          setProcessingQueue((prev) =>
            prev.map((item, idx) => (idx === i ? { ...item, status: 'done' } : item))
          );
        } catch (err) {
          console.error(err);
          setProcessingQueue((prev) =>
            prev.map((item, idx) =>
              idx === i ? { ...item, status: 'error', error: err.message } : item
            )
          );
        }
      }
    } else {
      // SINGLE PAGES: Pair every 2 images into 1 spread
      let currentSeq = existingCount;
      for (let i = 0; i < validFiles.length; i += 2) {
        const file1 = validFiles[i];
        const file2 = validFiles[i + 1] || null;

        setProcessingQueue((prev) =>
          prev.map((item, idx) =>
            idx === i || idx === i + 1 ? { ...item, status: 'processing' } : item
          )
        );

        try {
          currentSeq++;
          const spreadData = await processSinglePagePair(file1, file2, currentSeq);
          newSpreads.push(spreadData);
          setProcessingQueue((prev) =>
            prev.map((item, idx) =>
              idx === i || idx === i + 1 ? { ...item, status: 'done' } : item
            )
          );
        } catch (err) {
          console.error(err);
          setProcessingQueue((prev) =>
            prev.map((item, idx) =>
              idx === i || idx === i + 1 ? { ...item, status: 'error', error: err.message } : item
            )
          );
        }
      }
    }

    setIsProcessing(false);
    if (newSpreads.length > 0 && onSpreadsAdded) {
      let detectedDims = null;
      if (newSpreads[0]?.originalDimensions?.width && newSpreads[0]?.originalDimensions?.height) {
        detectedDims = detectDimensionsFromPixels(
          newSpreads[0].originalDimensions.width,
          newSpreads[0].originalDimensions.height,
          'in'
        );
      }
      onSpreadsAdded(newSpreads, detectedDims);
    }
  };

  const loadImage = (file) => {
    return new Promise((resolve, reject) => {
      // If already extracted as dataUrl (e.g. from PDF)
      if (file && file.dataUrl) {
        const img = new Image();
        img.onload = () => resolve({ img, dataUrl: file.dataUrl });
        img.onerror = () => reject(new Error('Corrupt image or PDF page.'));
        img.src = file.dataUrl;
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => resolve({ img, dataUrl: e.target.result });
        img.onerror = () => reject(new Error('Corrupt image file.'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsDataURL(file);
    });
  };

  // Mode 1: Process Wide Spread (Split down the middle with optimal scaling)
  const processWideSpreadFile = async (file, sequence) => {
    const { img } = await loadImage(file);
    const origWidth = img.naturalWidth;
    const origHeight = img.naturalHeight;

    // Scale to high-res display bounds (max spread width 2400px)
    const MAX_SPREAD_W = 2400;
    const scale = Math.min(1, MAX_SPREAD_W / origWidth);
    const targetWidth = Math.round(origWidth * scale);
    const targetHeight = Math.round(origHeight * scale);
    const halfWidth = Math.floor(targetWidth / 2);

    const pageStart = (sequence - 1) * 2 + 1;
    const pageEnd = sequence * 2;
    const spreadId = `spread-${String(sequence).padStart(3, '0')}`;

    // Full Spread Canvas (for Inspection Zoom)
    const spreadCanvas = document.createElement('canvas');
    spreadCanvas.width = targetWidth;
    spreadCanvas.height = targetHeight;
    const spreadCtx = spreadCanvas.getContext('2d');
    spreadCtx.drawImage(img, 0, 0, targetWidth, targetHeight);
    const spreadPreviewUrl = spreadCanvas.toDataURL('image/jpeg', 0.84);

    // Left Page Canvas
    const leftCanvas = document.createElement('canvas');
    leftCanvas.width = halfWidth;
    leftCanvas.height = targetHeight;
    const leftCtx = leftCanvas.getContext('2d');
    leftCtx.drawImage(img, 0, 0, origWidth / 2, origHeight, 0, 0, halfWidth, targetHeight);
    const leftPageUrl = leftCanvas.toDataURL('image/jpeg', 0.84);

    // Right Page Canvas
    const rightCanvas = document.createElement('canvas');
    rightCanvas.width = targetWidth - halfWidth;
    rightCanvas.height = targetHeight;
    const rightCtx = rightCanvas.getContext('2d');
    rightCtx.drawImage(
      img,
      origWidth / 2,
      0,
      origWidth - origWidth / 2,
      origHeight,
      0,
      0,
      targetWidth - halfWidth,
      targetHeight
    );
    const rightPageUrl = rightCanvas.toDataURL('image/jpeg', 0.84);

    // Thumbnail
    const thumbCanvas = document.createElement('canvas');
    const thumbWidth = 480;
    const thumbHeight = Math.round((origHeight / origWidth) * thumbWidth);
    thumbCanvas.width = thumbWidth;
    thumbCanvas.height = thumbHeight;
    const thumbCtx = thumbCanvas.getContext('2d');
    thumbCtx.drawImage(img, 0, 0, thumbWidth, thumbHeight);
    const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

    return {
      id: spreadId,
      sequence,
      originalFile: file.name,
      originalDimensions: { width: origWidth, height: origHeight },
      pageStart,
      pageEnd,
      spreadPreview: spreadPreviewUrl,
      spreadThumbnail: thumbUrl,
      leftPage: { pageNumber: pageStart, preview: leftPageUrl, thumbnail: leftPageUrl },
      rightPage: { pageNumber: pageEnd, preview: rightPageUrl, thumbnail: rightPageUrl },
    };
  };

  // Mode 2: Process 2 Single Images into 1 Spread Pair
  const processSinglePagePair = async (fileLeft, fileRight, sequence) => {
    const pageStart = (sequence - 1) * 2 + 1;
    const pageEnd = sequence * 2;
    const spreadId = `spread-${String(sequence).padStart(3, '0')}`;

    const leftData = await loadImage(fileLeft);
    let rightData = null;
    if (fileRight) {
      rightData = await loadImage(fileRight);
    }

    const MAX_PAGE_W = 1200;

    // Process Left Page
    const scaleLeft = Math.min(1, MAX_PAGE_W / leftData.img.naturalWidth);
    const leftW = Math.round(leftData.img.naturalWidth * scaleLeft);
    const leftH = Math.round(leftData.img.naturalHeight * scaleLeft);
    const leftCanvas = document.createElement('canvas');
    leftCanvas.width = leftW;
    leftCanvas.height = leftH;
    const leftCtx = leftCanvas.getContext('2d');
    leftCtx.drawImage(leftData.img, 0, 0, leftW, leftH);
    const leftPageUrl = leftCanvas.toDataURL('image/jpeg', 0.84);

    // Process Right Page
    let rightPageUrl = '';
    let rightW = leftW;
    let rightH = leftH;
    const rightCanvas = document.createElement('canvas');
    rightCanvas.width = rightW;
    rightCanvas.height = rightH;
    const rightCtx = rightCanvas.getContext('2d');

    if (rightData) {
      const scaleRight = Math.min(1, MAX_PAGE_W / rightData.img.naturalWidth);
      rightW = Math.round(rightData.img.naturalWidth * scaleRight);
      rightH = Math.round(rightData.img.naturalHeight * scaleRight);
      rightCanvas.width = rightW;
      rightCanvas.height = rightH;
      rightCtx.drawImage(rightData.img, 0, 0, rightW, rightH);
    } else {
      // Elegant blank matte backing for odd single page
      rightCtx.fillStyle = '#14171c';
      rightCtx.fillRect(0, 0, rightW, rightH);
    }
    rightPageUrl = rightCanvas.toDataURL('image/jpeg', 0.84);

    // Full Combined Spread Preview Canvas (Left page + Right page side by side)
    const combinedW = leftW + rightW;
    const combinedH = Math.max(leftH, rightH);
    const spreadCanvas = document.createElement('canvas');
    spreadCanvas.width = combinedW;
    spreadCanvas.height = combinedH;
    const sCtx = spreadCanvas.getContext('2d');
    sCtx.fillStyle = '#14171c';
    sCtx.fillRect(0, 0, combinedW, combinedH);
    sCtx.drawImage(leftCanvas, 0, 0);
    sCtx.drawImage(rightCanvas, leftW, 0);
    const spreadPreviewUrl = spreadCanvas.toDataURL('image/jpeg', 0.84);

    // Thumbnail Preview (combining left + right)
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 480;
    thumbCanvas.height = Math.round((leftH / (leftW * 2)) * 480);
    const tCtx = thumbCanvas.getContext('2d');
    tCtx.drawImage(leftData.img, 0, 0, 240, thumbCanvas.height);
    if (rightData) {
      tCtx.drawImage(rightData.img, 240, 0, 240, thumbCanvas.height);
    } else {
      tCtx.fillStyle = '#14171c';
      tCtx.fillRect(240, 0, 240, thumbCanvas.height);
    }
    const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

    return {
      id: spreadId,
      sequence,
      originalFile: `${fileLeft.name}${fileRight ? ` + ${fileRight.name}` : ''}`,
      originalDimensions: { width: combinedW, height: combinedH },
      pageStart,
      pageEnd,
      spreadPreview: spreadPreviewUrl,
      spreadThumbnail: thumbUrl,
      leftPage: { pageNumber: pageStart, preview: leftPageUrl, thumbnail: leftPageUrl },
      rightPage: {
        pageNumber: pageEnd,
        preview: rightPageUrl,
        thumbnail: rightPageUrl,
      },
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Upload Mode Selector */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: 'var(--color-bg-card)',
          padding: '6px',
          borderRadius: '8px',
          border: '1px solid var(--color-border)',
          width: 'fit-content',
        }}
      >
        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', padding: '0 8px' }}>
          Upload Format:
        </span>
        <button
          type="button"
          className={uploadMode === 'single' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setUploadMode('single')}
          style={{ padding: '6px 14px', fontSize: '0.82rem' }}
        >
          Single Pages (1 image = 1 page)
        </button>
        <button
          type="button"
          className={uploadMode === 'spread' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setUploadMode('spread')}
          style={{ padding: '6px 14px', fontSize: '0.82rem' }}
        >
          Panoramic Spreads (1 image = 2 pages)
        </button>
      </div>

      {/* Dropzone */}
      <div
        className={`upload-dropzone ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{ padding: '32px 20px' }}
      >
        <input
          type="file"
          ref={fileInputRef}
          multiple
          accept=".jpg,.jpeg,.png,.webp,.pdf,application/pdf"
          style={{ display: 'none' }}
          onChange={handleFileSelect}
        />
        <div className="dropzone-icon" style={{ width: '44px', height: '44px' }}>
          <UploadCloud size={24} />
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '2px' }}>
            {uploadMode === 'spread'
              ? 'Upload Panoramic Spreads'
              : 'Upload Individual Pages'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
            Drag &amp; drop photos or PDF here, or click to browse (JPEG, PNG, WebP, PDF)
          </div>
        </div>
      </div>

      {/* Progress Queue */}
      {processingQueue.length > 0 && (
        <div
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: '8px',
            padding: '12px 16px',
            maxHeight: '180px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            <span>
              Queue ({processingQueue.filter((q) => q.status === 'done').length}/{processingQueue.length})
            </span>
            {isProcessing && (
              <span style={{ color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Loader2 size={13} className="page-spinner" /> Processing...
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {processingQueue.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  background: 'var(--color-bg-elevated)',
                  borderRadius: '4px',
                  fontSize: '0.78rem',
                }}
              >
                <span style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name}
                </span>
                <div>
                  {item.status === 'done' && (
                    <span style={{ color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle size={13} /> Ready
                    </span>
                  )}
                  {item.status === 'processing' && <span style={{ color: 'var(--color-gold)' }}>Slicing...</span>}
                  {item.status === 'pending' && <span style={{ color: 'var(--color-text-tertiary)' }}>Pending</span>}
                  {item.status === 'error' && (
                    <span style={{ color: 'var(--color-error)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertTriangle size={13} /> Failed
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
