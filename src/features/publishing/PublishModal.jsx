import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  ExternalLink,
  QrCode,
  Sparkles,
  Share2,
} from 'lucide-react';
import { getPublicAlbumUrl, publishAlbum } from '../../services/albumStorage';
import { generateQrPngDataUrl, generateQrSvgString, downloadQrCode } from '../../utils/qrGenerator';

export function PublishModal({ album, isOpen, onClose, onAlbumPublished }) {
  const [qrPngUrl, setQrPngUrl] = useState('');
  const [qrSvgString, setQrSvgString] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    if (isOpen && album) {
      const publicUrl = getPublicAlbumUrl(album.albumId);
      generateQrPngDataUrl(publicUrl, 600).then(setQrPngUrl);
      generateQrSvgString(publicUrl).then(setQrSvgString);
    }
  }, [isOpen, album]);

  if (!isOpen || !album) return null;

  const publicUrl = getPublicAlbumUrl(album.albumId);

  const handleCopy = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handlePublish = () => {
    setIsPublishing(true);
    const updated = publishAlbum(album.albumId);
    if (onAlbumPublished) onAlbumPublished(updated);
    setTimeout(() => {
      setIsPublishing(false);
    }, 400);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '620px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ color: 'var(--color-gold)' }}>
              <Sparkles size={20} />
            </div>
            <h3 className="modal-title">Share Album &amp; QR</h3>
          </div>
          <button className="filmstrip-close" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body qr-modal-container">
          <div style={{ textAlign: 'center' }}>
            <h4 className="editorial-title" style={{ fontSize: '1.2rem', marginBottom: '4px' }}>
              {album.title}
            </h4>
            <p className="editorial-subtitle" style={{ color: 'var(--color-gold)' }}>
              {album.coupleNames} • {album.totalPages || album.totalSpreads * 2} Pages
            </p>
          </div>

          {/* QR Code Presentation */}
          <div className="qr-code-box">
            {qrPngUrl ? (
              <img
                src={qrPngUrl}
                alt="Album QR Code"
                style={{ width: '220px', height: '220px', display: 'block' }}
              />
            ) : (
              <div
                style={{
                  width: '220px',
                  height: '220px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div className="page-spinner" />
              </div>
            )}
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
            Scan with phone camera to open photobook
          </p>

          {/* Unique Shareable URL */}
          <div className="qr-url-box">
            <span className="qr-url-text">{publicUrl}</span>
            <button className="btn-secondary" onClick={handleCopy} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
              {copiedUrl ? <Check size={14} color="var(--color-success)" /> : <Copy size={14} />}
              <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* QR Download Options */}
          <div className="qr-actions-row">
            <button
              className="btn-secondary"
              onClick={() => downloadQrCode(qrPngUrl, `${album.albumId}-qr.png`, 'png')}
              disabled={!qrPngUrl}
            >
              <Download size={15} />
              <span>Download PNG (600px)</span>
            </button>
            <button
              className="btn-secondary"
              onClick={() => downloadQrCode(qrSvgString, `${album.albumId}-qr.svg`, 'svg')}
              disabled={!qrSvgString}
            >
              <Download size={15} />
              <span>Download Vector SVG</span>
            </button>
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <a
            href={`#/a/${album.albumId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            <ExternalLink size={15} />
            <span>Open Mobile Reader</span>
          </a>

          <div style={{ display: 'flex', gap: '10px' }}>
            {album.status !== 'published' && (
              <button className="btn-primary" onClick={handlePublish} disabled={isPublishing}>
                <Share2 size={15} />
                <span>{isPublishing ? 'Publishing...' : 'Mark as Published'}</span>
              </button>
            )}
            <button className="btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
