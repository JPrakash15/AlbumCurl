import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  Upload,
  ArrowLeft,
  QrCode,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import jsQR from 'jsqr';

export function ClientScanPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('camera'); // 'camera' | 'upload' | 'code'
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [scannedAlbumId, setScannedAlbumId] = useState(null);
  const [manualCode, setManualCode] = useState('');
  const [facingMode, setFacingMode] = useState('environment'); // 'environment' (back) | 'user' (front)

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);
  const fileInputRef = useRef(null);

  // Parse album ID from scanned text or full URL
  const extractAlbumId = (scannedText) => {
    if (!scannedText) return null;
    const text = scannedText.trim();

    // Pattern 1: URL with #/a/albumId or /a/albumId
    const hashMatch = text.match(/#\/a\/([a-zA-Z0-9_-]+)/);
    if (hashMatch && hashMatch[1]) return hashMatch[1];

    const pathMatch = text.match(/\/a\/([a-zA-Z0-9_-]+)/);
    if (pathMatch && pathMatch[1]) return pathMatch[1];

    // Pattern 2: Raw clean album slug (e.g. wedding-demo, elena-alexander-xyz)
    if (/^[a-zA-Z0-9_-]+$/.test(text)) {
      return text;
    }

    return null;
  };

  const handleScanSuccess = (rawText) => {
    const albumId = extractAlbumId(rawText);
    if (albumId) {
      setScannedAlbumId(albumId);
      stopCamera();
      // Smooth redirect after brief visual confirmation
      setTimeout(() => {
        navigate(`/a/${albumId}`);
      }, 700);
    } else {
      alert(`Scanned QR code content is not a wedding album link:\n"${rawText}"`);
    }
  };

  // Start Camera Stream
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setCameraActive(true);
        requestScanFrame();
      }
    } catch (err) {
      console.error('Camera access error:', err);
      setCameraError('Camera access denied or unavailable. You can upload an image or enter the album code below.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const toggleCameraFacing = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
  };

  // Scanning loop for camera video frames
  const requestScanFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && code.data) {
        handleScanSuccess(code.data);
        return;
      }
    }

    animationFrameRef.current = requestAnimationFrame(requestScanFrame);
  };

  useEffect(() => {
    if (activeTab === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [activeTab, facingMode]);

  // Decode uploaded image file
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code && code.data) {
          handleScanSuccess(code.data);
        } else {
          alert('Could not find a valid QR code in this image. Please make sure the QR code is clearly visible.');
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    const cleanId = extractAlbumId(manualCode);
    if (cleanId) {
      navigate(`/a/${cleanId}`);
    } else {
      alert('Please enter a valid Album ID.');
    }
  };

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
        <button className="btn-secondary" onClick={() => navigate('/')} style={{ padding: '6px 12px' }}>
          <ArrowLeft size={16} />
          <span>Home</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <QrCode size={18} color="var(--color-gold)" />
          <span className="editorial-title" style={{ fontSize: '1rem', letterSpacing: '0.1em' }}>
            SCAN ALBUM QR
          </span>
        </div>

        <button className="btn-secondary" onClick={() => navigate('/admin')} style={{ padding: '6px 12px' }}>
          <span>Studio</span>
        </button>
      </header>

      {/* Main Scanner Container */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 20px',
          maxWidth: '560px',
          width: '100%',
          margin: '0 auto',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h1 className="editorial-title" style={{ fontSize: '1.6rem', marginBottom: '6px' }}>
            Open Your Wedding Album
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
            Scan the QR code on your wedding album box, card, or print
          </p>
        </div>

        {/* Tab Switcher */}
        <div
          style={{
            display: 'flex',
            background: 'var(--color-bg-card)',
            padding: '4px',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--color-border)',
            marginBottom: '24px',
            width: '100%',
            maxWidth: '380px',
          }}
        >
          <button
            type="button"
            className={activeTab === 'camera' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setActiveTab('camera')}
            style={{ flex: 1, padding: '7px 0', fontSize: '0.8rem', borderRadius: 'var(--radius-full)' }}
          >
            <Camera size={14} />
            <span>Camera</span>
          </button>
          <button
            type="button"
            className={activeTab === 'upload' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setActiveTab('upload')}
            style={{ flex: 1, padding: '7px 0', fontSize: '0.8rem', borderRadius: 'var(--radius-full)' }}
          >
            <Upload size={14} />
            <span>Upload Image</span>
          </button>
          <button
            type="button"
            className={activeTab === 'code' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setActiveTab('code')}
            style={{ flex: 1, padding: '7px 0', fontSize: '0.8rem', borderRadius: 'var(--radius-full)' }}
          >
            <QrCode size={14} />
            <span>Album Code</span>
          </button>
        </div>

        {/* Success Feedback Overlay */}
        {scannedAlbumId && (
          <div
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-success)',
              borderRadius: '12px',
              padding: '24px',
              textAlign: 'center',
              width: '100%',
              marginBottom: '20px',
              animation: 'fadeIn 0.2s ease-in',
            }}
          >
            <CheckCircle size={36} color="var(--color-success)" style={{ margin: '0 auto 10px' }} />
            <h3 style={{ fontSize: '1.1rem', marginBottom: '4px' }}>Album Detected!</h3>
            <p style={{ color: 'var(--color-gold)', fontSize: '0.88rem' }}>Opening {scannedAlbumId}...</p>
          </div>
        )}

        {/* TAB 1: Live Camera Scanner */}
        {activeTab === 'camera' && !scannedAlbumId && (
          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '420px',
                height: '380px',
                background: '#0d0f12',
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid var(--color-border)',
                boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <video
                ref={videoRef}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: cameraActive ? 'block' : 'none',
                }}
              />
              <canvas ref={canvasRef} style={{ display: 'none' }} />

              {!cameraActive && (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--color-text-secondary)' }}>
                  {cameraError ? (
                    <>
                      <AlertCircle size={36} color="var(--color-error)" style={{ margin: '0 auto 12px' }} />
                      <p style={{ fontSize: '0.85rem', marginBottom: '16px' }}>{cameraError}</p>
                      <button className="btn-secondary" onClick={startCamera}>
                        Retry Camera
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="page-spinner" style={{ margin: '0 auto 16px' }} />
                      <p style={{ fontSize: '0.85rem' }}>Starting camera...</p>
                    </>
                  )}
                </div>
              )}

              {/* Viewfinder Target Reticle & Laser */}
              {cameraActive && (
                <div
                  style={{
                    position: 'absolute',
                    width: '240px',
                    height: '240px',
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {/* Top-Left Reticle Corner */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '32px',
                      height: '32px',
                      borderTop: '3px solid var(--color-gold)',
                      borderLeft: '3px solid var(--color-gold)',
                      borderTopLeftRadius: '8px',
                    }}
                  />
                  {/* Top-Right Reticle Corner */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      width: '32px',
                      height: '32px',
                      borderTop: '3px solid var(--color-gold)',
                      borderRight: '3px solid var(--color-gold)',
                      borderTopRightRadius: '8px',
                    }}
                  />
                  {/* Bottom-Left Reticle Corner */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      width: '32px',
                      height: '32px',
                      borderBottom: '3px solid var(--color-gold)',
                      borderLeft: '3px solid var(--color-gold)',
                      borderBottomLeftRadius: '8px',
                    }}
                  />
                  {/* Bottom-Right Reticle Corner */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: '32px',
                      height: '32px',
                      borderBottom: '3px solid var(--color-gold)',
                      borderRight: '3px solid var(--color-gold)',
                      borderBottomRightRadius: '8px',
                    }}
                  />

                  {/* Animated Gold Laser Line */}
                  <div
                    style={{
                      position: 'absolute',
                      width: '90%',
                      height: '2px',
                      background: 'linear-gradient(90deg, transparent, #cbb279, transparent)',
                      boxShadow: '0 0 12px var(--color-gold)',
                      animation: 'scanLaser 2.2s ease-in-out infinite alternate',
                    }}
                  />
                </div>
              )}
            </div>

            {/* Camera Controls */}
            {cameraActive && (
              <div style={{ marginTop: '14px', display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={toggleCameraFacing}
                  style={{ padding: '6px 12px', fontSize: '0.8rem', gap: '6px' }}
                >
                  <RefreshCw size={13} />
                  <span>Switch Camera ({facingMode === 'environment' ? 'Back' : 'Front'})</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Upload QR Image / Screenshot */}
        {activeTab === 'upload' && !scannedAlbumId && (
          <div
            style={{
              width: '100%',
              maxWidth: '420px',
              border: '2px dashed var(--color-border)',
              borderRadius: '16px',
              padding: '48px 24px',
              textAlign: 'center',
              cursor: 'pointer',
              background: 'var(--color-bg-card)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
            <div className="dropzone-icon" style={{ width: '50px', height: '50px' }}>
              <Upload size={24} />
            </div>
            <div style={{ fontWeight: 600, fontSize: '1rem' }}>Upload QR Code Image</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', maxWidth: '280px' }}>
              Choose a photo or screenshot containing your wedding album QR code
            </div>
          </div>
        )}

        {/* TAB 3: Enter Manual Album Code */}
        {activeTab === 'code' && !scannedAlbumId && (
          <form
            onSubmit={handleManualSubmit}
            style={{
              width: '100%',
              maxWidth: '420px',
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.78rem' }}>
                Album Code or URL
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. wedding-demo"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                autoFocus
                required
              />
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%', padding: '10px' }}>
              <span>Open Album</span>
            </button>
          </form>
        )}
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--color-border)',
          padding: '16px 24px',
          textAlign: 'center',
          fontSize: '0.75rem',
          color: 'var(--color-text-tertiary)',
        }}
      >
        Atelier Wedding Photobooks • Client QR Reader
      </footer>
    </div>
  );
}
