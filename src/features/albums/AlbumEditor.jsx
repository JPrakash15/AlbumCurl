import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Share2,
  Eye,
  Trash2,
  MoveUp,
  MoveDown,
  Image as ImageIcon,
  BookOpen,
  Calendar,
  Heart,
  Upload,
} from 'lucide-react';
import {
  fetchAlbumManifest,
  updateAlbum,
  getPublicAlbumUrl,
} from '../../services/albumStorage';
import { BulkSpreadUploader } from '../uploader/BulkSpreadUploader';
import { PublishModal } from '../publishing/PublishModal';
import { AlbumDimensionsInput } from './AlbumDimensionsInput';
import { detectDimensionsFromPixels } from '../../utils/dimensionCalculator';

export function AlbumEditor() {
  const { id: albumId } = useParams();
  const navigate = useNavigate();

  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [coupleNames, setCoupleNames] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [spreads, setSpreads] = useState([]);
  const [dimensions, setDimensions] = useState({
    unit: 'in',
    pageWidth: 12,
    pageHeight: 12,
    spreadWidth: 24,
    spreadHeight: 12,
    aspectRatio: 1.0,
    spreadAspectRatio: 2.0,
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const coverInputRef = useRef(null);

  useEffect(() => {
    fetchAlbumManifest(albumId)
      .then((data) => {
        setAlbum(data);
        setTitle(data.title || '');
        setCoupleNames(data.coupleNames || '');
        setEventDate(data.eventDate || '');
        setCoverUrl(data.cover || '');
        setSpreads(data.spreads || []);

        if (data.dimensions) {
          setDimensions(data.dimensions);
        } else if (data.spreads && data.spreads[0]?.originalDimensions) {
          const dims = detectDimensionsFromPixels(
            data.spreads[0].originalDimensions.width,
            data.spreads[0].originalDimensions.height,
            'in'
          );
          setDimensions(dims);
        }

        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load album for editing:', err);
        setLoading(false);
      });
  }, [albumId]);

  const saveCurrentState = async (customSpreads = null) => {
    const listToSave = customSpreads || spreads;
    const updatedSpreads = listToSave.map((spread, idx) => {
      const seq = idx + 1;
      const pageStart = (seq - 1) * 2 + 1;
      const pageEnd = seq * 2;
      return {
        ...spread,
        sequence: seq,
        pageStart,
        pageEnd,
        leftPage: {
          ...(spread.leftPage || {}),
          pageNumber: pageStart,
        },
        rightPage: {
          ...(spread.rightPage || {}),
          pageNumber: pageEnd,
        },
      };
    });

    const updates = {
      title,
      coupleNames,
      eventDate,
      cover: coverUrl,
      coverThumbnail: coverUrl,
      dimensions,
      aspectRatio: dimensions.aspectRatio,
      spreads: updatedSpreads,
      totalSpreads: updatedSpreads.length,
      totalPages: updatedSpreads.length * 2,
      updatedAt: new Date().toISOString(),
    };

    const saved = await updateAlbum(albumId, updates);
    setAlbum(saved);
    setSpreads(updatedSpreads);
    setHasUnsavedChanges(false);
    return saved;
  };

  const handleSave = () => {
    if (!hasUnsavedChanges) return;
    setIsReviewModalOpen(true);
  };

  const handleConfirmSave = async () => {
    setIsReviewModalOpen(false);
    await saveCurrentState();
  };

  const handleSpreadsAdded = (newSpreads, detectedDims) => {
    const combined = [...spreads, ...newSpreads];
    setSpreads(combined);
    if (detectedDims && spreads.length === 0) {
      setDimensions(detectedDims);
    }
    setHasUnsavedChanges(true);
  };

  const handlePreviewReader = async () => {
    await saveCurrentState();
    window.open(`#/a/${albumId}`, '_blank');
  };

  const handleOpenPublish = async () => {
    await saveCurrentState();
    setIsPublishModalOpen(true);
  };

  const handleDeleteSpread = (spreadId) => {
    if (confirm('Are you sure you want to remove this spread?')) {
      setSpreads((prev) => prev.filter((s) => s.id !== spreadId));
      setHasUnsavedChanges(true);
    }
  };

  const handleMoveSpread = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= spreads.length) return;
    const reordered = [...spreads];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    setSpreads(reordered);
    setHasUnsavedChanges(true);
  };

  // Drag and drop reordering
  const handleDragStart = (idx) => {
    setDraggedIdx(idx);
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
  };

  const handleDropSpread = (dropIdx) => {
    if (draggedIdx === null || draggedIdx === dropIdx) return;
    handleMoveSpread(draggedIdx, dropIdx);
    setDraggedIdx(null);
  };

  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCoverUrl(event.target.result);
      setHasUnsavedChanges(true);
    };
    reader.readAsDataURL(file);
  };

  const resolveThumbUrl = (relPath) => {
    if (!relPath) return '';
    if (relPath.startsWith('http') || relPath.startsWith('data:')) return relPath;
    if (albumId === 'wedding-demo') return `./albums/wedding-demo/${relPath}`;
    return `./albums/${albumId}/${relPath}`;
  };

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <div className="page-spinner" />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1300px', margin: '0 auto', padding: '32px 24px' }}>
      {/* Top Header Navigation */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '32px',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn-secondary" onClick={() => navigate('/admin')}>
            <ArrowLeft size={16} />
            <span>Dashboard</span>
          </button>
          <div>
            <h1 className="editorial-title" style={{ fontSize: '1.6rem' }}>
              {title || 'Edit Wedding Album'}
            </h1>
            <p className="editorial-subtitle" style={{ color: 'var(--color-gold)' }}>
              {coupleNames || 'Elena & Alexander'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            className="btn-secondary"
            onClick={handlePreviewReader}
            title="Preview Book Reader"
          >
            <Eye size={16} />
            <span>Preview Reader</span>
          </button>

          <button
            className="btn-secondary"
            onClick={handleOpenPublish}
            title="Publish &amp; Share QR"
          >
            <Share2 size={16} />
            <span>Publish &amp; QR</span>
          </button>

          <button
            className={hasUnsavedChanges ? 'btn-primary' : 'btn-secondary'}
            onClick={handleSave}
            disabled={!hasUnsavedChanges}
            style={{ minWidth: '110px', opacity: hasUnsavedChanges ? 1 : 0.6 }}
          >
            <Save size={16} />
            <span>{hasUnsavedChanges ? 'Save Changes' : 'Saved ✓'}</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '32px' }}>
        {/* Left Column: Spreads List & Bulk Uploader */}
        <div>
          {/* Bulk Uploader */}
          <div style={{ marginBottom: '32px' }}>
            <BulkSpreadUploader
              onSpreadsAdded={handleSpreadsAdded}
              existingCount={spreads.length}
            />
          </div>

          {/* Ordered Spreads Section */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
              }}
            >
              <h3 className="editorial-title" style={{ fontSize: '1.1rem' }}>
                Album Spreads ({spreads.length} Spreads • {spreads.length * 2} Pages)
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-tertiary)' }}>
                Drag cards or use arrows to reorder spreads
              </span>
            </div>

            {spreads.length === 0 ? (
              <div
                style={{
                  padding: '48px',
                  textAlign: 'center',
                  background: 'var(--color-bg-card)',
                  border: '1px dashed var(--color-border)',
                  borderRadius: '12px',
                  color: 'var(--color-text-secondary)',
                }}
              >
                No spreads added yet. Upload double-page spreads above to populate this photobook.
              </div>
            ) : (
              <div className="spreads-order-grid">
                {spreads.map((spread, idx) => {
                  const pageStart = (idx + 1) * 2 - 1;
                  const pageEnd = (idx + 1) * 2;
                  const thumb = resolveThumbUrl(
                    spread.spreadThumbnail || spread.thumbnail || spread.spreadPreview
                  );

                  return (
                    <div
                      key={spread.id || idx}
                      className={`spread-order-card ${draggedIdx === idx ? 'dragging' : ''}`}
                      draggable
                      onDragStart={() => handleDragStart(idx)}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDrop={() => handleDropSpread(idx)}
                    >
                      <div className="spread-order-thumb">
                        <img src={thumb} alt={`Spread ${idx + 1}`} loading="lazy" />
                        <span className="spread-sequence-badge">Spread {idx + 1}</span>
                      </div>

                      <div className="spread-order-body">
                        <div className="spread-order-info">
                          <span className="spread-pages-label">
                            Pages {pageStart}–{pageEnd}
                          </span>
                          <span className="spread-file-label">
                            {spread.originalFile || spread.id}
                          </span>
                        </div>

                        <div className="spread-order-actions">
                          <button
                            className="order-btn"
                            disabled={idx === 0}
                            onClick={() => handleMoveSpread(idx, idx - 1)}
                            title="Move Earlier"
                          >
                            <MoveUp size={15} />
                          </button>
                          <button
                            className="order-btn"
                            disabled={idx === spreads.length - 1}
                            onClick={() => handleMoveSpread(idx, idx + 1)}
                            title="Move Later"
                          >
                            <MoveDown size={15} />
                          </button>
                          <button
                            className="order-btn"
                            style={{ color: 'var(--color-error)' }}
                            onClick={() => handleDeleteSpread(spread.id)}
                            title="Delete Spread"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Album Details & Hardcover Customization */}
        <div>
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              position: 'sticky',
              top: '90px',
            }}
          >
            <h3 className="editorial-title" style={{ fontSize: '1rem', letterSpacing: '0.1em' }}>
              Album Metadata
            </h3>

            {/* Cover Image Upload / Preview */}
            <div className="form-group">
              <label className="form-label">Hardcover Image</label>
              <div
                style={{
                  width: '100%',
                  height: '200px',
                  background: '#111',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  position: 'relative',
                  border: '1px solid var(--color-border)',
                  cursor: 'pointer',
                }}
                onClick={() => coverInputRef.current?.click()}
              >
                {coverUrl ? (
                  <img
                    src={resolveThumbUrl(coverUrl)}
                    alt="Cover Preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    style={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    <BookOpen size={32} />
                    <span style={{ fontSize: '0.8rem' }}>Upload Hardcover</span>
                  </div>
                )}
              </div>
              <input
                type="file"
                ref={coverInputRef}
                accept=".jpg,.jpeg,.png,.webp"
                style={{ display: 'none' }}
                onChange={handleCoverUpload}
              />
            </div>

            {/* Dynamic Physical Album Dimensions */}
            <AlbumDimensionsInput
              dimensions={dimensions}
              onChange={(dims) => {
                setDimensions(dims);
                setHasUnsavedChanges(true);
              }}
              uploadedSpreads={spreads}
            />

            <div className="form-group">
              <label className="form-label">Album Title</label>
              <input
                type="text"
                className="form-input"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                placeholder="e.g. Elena &amp; Alexander — The Wedding Edition"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Couple Names</label>
              <input
                type="text"
                className="form-input"
                value={coupleNames}
                onChange={(e) => {
                  setCoupleNames(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                placeholder="e.g. Elena &amp; Alexander"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Wedding Date</label>
              <input
                type="date"
                className="form-input"
                value={eventDate}
                onChange={(e) => {
                  setEventDate(e.target.value);
                  setHasUnsavedChanges(true);
                }}
              />
            </div>

            <div
              style={{
                borderTop: '1px solid var(--color-border-subtle)',
                paddingTop: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                fontSize: '0.8rem',
                color: 'var(--color-text-tertiary)',
              }}
            >
              <div>Unique ID: <code style={{ color: 'var(--color-gold)' }}>{albumId}</code></div>
              <div>Public URL: <code style={{ color: 'var(--color-text-secondary)' }}>{getPublicAlbumUrl(albumId)}</code></div>
            </div>
          </div>
        </div>
      </div>

      {/* Publish & QR Code Modal */}
      <PublishModal
        album={album}
        isOpen={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        onAlbumPublished={(updated) => setAlbum(updated)}
      />

      {/* Save Review Modal */}
      {isReviewModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
          onClick={() => setIsReviewModalOpen(false)}
        >
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '32px',
              maxWidth: '540px',
              width: '100%',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              className="editorial-title"
              style={{
                fontSize: '1.2rem',
                marginBottom: '6px',
                textAlign: 'center',
              }}
            >
              Review Album Settings
            </h2>
            <p
              style={{
                fontSize: '0.82rem',
                color: 'var(--color-text-secondary)',
                textAlign: 'center',
                marginBottom: '24px',
              }}
            >
              Please confirm the following settings before saving.
            </p>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1px',
                marginBottom: '24px',
                borderRadius: '8px',
                overflow: 'hidden',
                border: '1px solid var(--color-border)',
              }}
            >
              {[
                { label: 'Album Title', value: title || '—' },
                { label: 'Couple Names', value: coupleNames || '—' },
                { label: 'Wedding Date', value: eventDate || '—' },
                {
                  label: 'Page Dimensions',
                  value: `${dimensions.pageWidth} × ${dimensions.pageHeight} ${dimensions.unit}`,
                },
                {
                  label: 'Spread Dimensions',
                  value: `${dimensions.spreadWidth} × ${dimensions.spreadHeight} ${dimensions.unit}`,
                },
                {
                  label: 'Aspect Ratio (Page)',
                  value: `${(dimensions.aspectRatio ?? 0).toFixed(2)} : 1`,
                },
                { label: 'Total Spreads', value: String(spreads.length) },
                {
                  label: 'Total Pages',
                  value: String(spreads.length * 2),
                },
                {
                  label: 'Cover Image',
                  value: coverUrl ? '✓ Uploaded' : '— Not set',
                },
                { label: 'Album ID', value: albumId },
              ].map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 16px',
                    background: 'var(--color-bg-elevated)',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    {row.label}
                  </span>
                  <span
                    style={{
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: 'var(--color-text-primary)',
                      textAlign: 'right',
                      maxWidth: '260px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                gap: '12px',
                justifyContent: 'flex-end',
              }}
            >
              <button
                className="btn-secondary"
                onClick={() => setIsReviewModalOpen(false)}
                style={{ padding: '10px 20px' }}
              >
                <span>Cancel</span>
              </button>
              <button
                className="btn-primary"
                onClick={handleConfirmSave}
                style={{ padding: '10px 24px' }}
              >
                <Save size={16} />
                <span>Confirm & Save</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
