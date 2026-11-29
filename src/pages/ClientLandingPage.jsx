import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  QrCode,
  ArrowRight,
  Smartphone,
  Sparkles,
  Layers,
  Camera,
  Plus,
} from 'lucide-react';
import { getPublicAlbumUrl, fetchAllAlbums } from '../services/albumStorage';
import { generateQrPngDataUrl } from '../utils/qrGenerator';

export function ClientLandingPage() {
  const navigate = useNavigate();
  const [featuredAlbum, setFeaturedAlbum] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllAlbums()
      .then((albums) => {
        const published = albums.find((a) => a.spreads && a.spreads.length > 0) || albums[0] || null;
        setFeaturedAlbum(published);
        if (published) {
          const publicUrl = getPublicAlbumUrl(published.albumId);
          generateQrPngDataUrl(publicUrl, 400).then(setQrUrl);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.warn(err);
        setLoading(false);
      });
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at 50% 30%, #15181f 0%, #0a0b0d 100%)',
        color: 'var(--color-text-primary)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Navbar */}
      <header
        style={{
          height: '64px',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BookOpen size={20} color="var(--color-gold)" />
          <span className="editorial-title" style={{ fontSize: '1.1rem', letterSpacing: '0.12em' }}>
            ATELIER
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            className="btn-secondary"
            onClick={() => navigate('/scan')}
            style={{ fontSize: '0.82rem', padding: '6px 14px', gap: '6px' }}
          >
            <Camera size={14} color="var(--color-gold)" />
            <span>Scan QR</span>
          </button>
          <button
            className="btn-secondary"
            onClick={() => navigate('/admin')}
            style={{ fontSize: '0.82rem', padding: '6px 14px' }}
          >
            <span>Studio Portal</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </header>

      {/* Main Hero */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 20px',
          textAlign: 'center',
          maxWidth: '900px',
          margin: '0 auto',
        }}
      >
        <h1
          className="editorial-title"
          style={{
            fontSize: 'clamp(2rem, 4vw, 3rem)',
            fontWeight: 400,
            lineHeight: 1.2,
            marginBottom: '8px',
          }}
        >
          Digital Wedding Album
        </h1>

        <p
          style={{
            fontSize: '0.95rem',
            color: 'var(--color-text-secondary)',
            marginBottom: '32px',
          }}
        >
          Realistic 3D page turning on mobile &amp; desktop
        </p>

        {loading ? (
          <div style={{ padding: '60px' }}>
            <div className="page-spinner" />
          </div>
        ) : featuredAlbum ? (
          /* When Albums Exist */
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '28px',
              flexWrap: 'wrap',
              justifyContent: 'center',
              marginBottom: '40px',
            }}
          >
            {/* Book Cover Card */}
            <div
              onClick={() => navigate(`/a/${featuredAlbum.albumId}`)}
              style={{
                width: '240px',
                height: '320px',
                background: 'linear-gradient(145deg, #221c18 0%, #110e0c 100%)',
                borderRadius: '6px',
                boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                borderRight: '3px solid #2e241e',
                transition: 'transform 0.2s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
            >
              <div style={{ marginTop: '20px', color: 'var(--color-gold)' }}>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    border: '1px solid var(--color-gold)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem',
                    fontFamily: 'var(--font-serif)',
                  }}
                >
                  {featuredAlbum.coupleNames ? featuredAlbum.coupleNames.substring(0, 3).toUpperCase() : '✦'}
                </div>
              </div>

              <div>
                <h3 className="editorial-title" style={{ fontSize: '1.1rem', color: '#fff', marginBottom: '4px' }}>
                  {featuredAlbum.coupleNames || featuredAlbum.title}
                </h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--color-gold)' }}>
                  Wedding Album
                </p>
              </div>

              <span
                style={{
                  fontSize: '0.72rem',
                  letterSpacing: '0.12em',
                  color: 'var(--color-gold)',
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  width: '100%',
                  paddingTop: '10px',
                }}
              >
                OPEN ALBUM →
              </span>
            </div>

            {/* Quick QR Card */}
            <div
              style={{
                background: 'var(--color-bg-card)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                width: '240px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-gold)', fontSize: '0.82rem', fontWeight: 600 }}>
                <Smartphone size={16} />
                <span>Scan on Mobile</span>
              </div>

              {qrUrl ? (
                <div
                  style={{
                    background: '#fff',
                    padding: '10px',
                    borderRadius: '6px',
                    boxShadow: '0 6px 16px rgba(0,0,0,0.4)',
                  }}
                >
                  <img src={qrUrl} alt="Album QR" style={{ width: '130px', height: '130px', display: 'block' }} />
                </div>
              ) : (
                <div style={{ width: '130px', height: '130px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div className="page-spinner" />
                </div>
              )}

              <button
                className="btn-primary"
                onClick={() => navigate(`/a/${featuredAlbum.albumId}`)}
                style={{ width: '100%', padding: '8px 14px', fontSize: '0.82rem' }}
              >
                <BookOpen size={15} />
                <span>Open in Browser</span>
              </button>

              <button
                className="btn-secondary"
                onClick={() => navigate('/scan')}
                style={{ width: '100%', padding: '7px 14px', fontSize: '0.8rem', gap: '6px' }}
              >
                <Camera size={14} color="var(--color-gold)" />
                <span>Scan Printed QR</span>
              </button>
            </div>
          </div>
        ) : (
          /* Empty State: When No Albums Exist Yet */
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '36px 32px',
              maxWidth: '440px',
              width: '100%',
              marginBottom: '40px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: 'rgba(203,178,121,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-gold)',
              }}
            >
              <BookOpen size={24} />
            </div>

            <h3 className="editorial-title" style={{ fontSize: '1.2rem' }}>
              Welcome to Your Studio
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', lineHeight: 1.4 }}>
              Create your first wedding photobook to upload custom spreads and generate client QR codes.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', marginTop: '6px' }}>
              <button
                className="btn-primary"
                onClick={() => navigate('/admin')}
                style={{ width: '100%', padding: '10px 16px', fontSize: '0.85rem' }}
              >
                <Plus size={16} />
                <span>Create Wedding Album</span>
              </button>

              <button
                className="btn-secondary"
                onClick={() => navigate('/scan')}
                style={{ width: '100%', padding: '9px 16px', fontSize: '0.82rem', gap: '6px' }}
              >
                <Camera size={15} color="var(--color-gold)" />
                <span>Scan Client QR Code</span>
              </button>
            </div>
          </div>
        )}

        {/* 3 Core Highlights */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
            width: '100%',
            borderTop: '1px solid var(--color-border)',
            paddingTop: '28px',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={16} />
              <strong style={{ fontSize: '0.88rem' }}>3D Page Curl</strong>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
              Realistic paper physics and natural shadows.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={16} />
              <strong style={{ fontSize: '0.88rem' }}>100+ Spreads</strong>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
              Fast memory-efficient loading on mobile.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ color: 'var(--color-gold)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <QrCode size={16} />
              <strong style={{ fontSize: '0.88rem' }}>Printable QR</strong>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
              PNG &amp; vector SVG for wedding boxes and cards.
            </p>
          </div>
        </div>
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--color-border)',
          padding: '16px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: 'var(--color-text-tertiary)',
        }}
      >
        <span>Atelier Studio © 2026</span>
        <span>Photobook Platform</span>
      </footer>
    </div>
  );
}
