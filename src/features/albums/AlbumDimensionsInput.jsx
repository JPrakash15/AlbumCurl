import React, { useState, useEffect } from 'react';
import { Sliders, Sparkles, RefreshCw } from 'lucide-react';
import {
  UNITS,
  STANDARD_ALBUM_PRESETS,
  convertUnit,
  detectDimensionsFromPixels,
} from '../../utils/dimensionCalculator';

export function AlbumDimensionsInput({
  dimensions,
  onChange,
  uploadedSpreads = [],
}) {
  const currentUnit = dimensions?.unit || 'in';
  const currentPageW = dimensions?.pageWidth ?? 12;
  const currentPageH = dimensions?.pageHeight ?? 12;

  const [selectedPreset, setSelectedPreset] = useState('custom');

  // Check if current matches any preset
  useEffect(() => {
    const match = STANDARD_ALBUM_PRESETS.find(
      (p) =>
        p.id !== 'custom' &&
        p.unit === currentUnit &&
        Math.abs(p.pageWidth - currentPageW) < 0.1 &&
        Math.abs(p.pageHeight - currentPageH) < 0.1
    );
    setSelectedPreset(match ? match.id : 'custom');
  }, [currentUnit, currentPageW, currentPageH]);

  const handleUnitChange = (newUnit) => {
    if (newUnit === currentUnit) return;
    const convertedW = convertUnit(currentPageW, currentUnit, newUnit);
    const convertedH = convertUnit(currentPageH, currentUnit, newUnit);

    const singleRatio = convertedW / convertedH;
    const spreadRatio = (convertedW * 2) / convertedH;

    onChange({
      unit: newUnit,
      pageWidth: convertedW,
      pageHeight: convertedH,
      spreadWidth: newUnit === 'px' ? convertedW * 2 : parseFloat((convertedW * 2).toFixed(2)),
      spreadHeight: convertedH,
      aspectRatio: singleRatio,
      spreadAspectRatio: spreadRatio,
    });
  };

  const handlePresetSelect = (presetId) => {
    setSelectedPreset(presetId);
    if (presetId === 'custom') return;

    const preset = STANDARD_ALBUM_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    const singleRatio = preset.pageWidth / preset.pageHeight;
    const spreadRatio = (preset.pageWidth * 2) / preset.pageHeight;

    onChange({
      unit: preset.unit,
      pageWidth: preset.pageWidth,
      pageHeight: preset.pageHeight,
      spreadWidth: preset.pageWidth * 2,
      spreadHeight: preset.pageHeight,
      aspectRatio: singleRatio,
      spreadAspectRatio: spreadRatio,
    });
  };

  const handleCustomDimensionChange = (field, rawVal) => {
    const val = parseFloat(rawVal) || 0;
    const newW = field === 'width' ? val : currentPageW;
    const newH = field === 'height' ? val : currentPageH;

    const singleRatio = newH > 0 ? newW / newH : 1;
    const spreadRatio = newH > 0 ? (newW * 2) / newH : 2;

    setSelectedPreset('custom');
    onChange({
      unit: currentUnit,
      pageWidth: newW,
      pageHeight: newH,
      spreadWidth: currentUnit === 'px' ? newW * 2 : parseFloat((newW * 2).toFixed(2)),
      spreadHeight: newH,
      aspectRatio: singleRatio,
      spreadAspectRatio: spreadRatio,
    });
  };

  // Auto-detect dimensions from first uploaded spread
  const handleAutoDetect = () => {
    if (!uploadedSpreads || uploadedSpreads.length === 0) {
      alert('Upload at least one photo spread first to auto-detect dimensions.');
      return;
    }

    const first = uploadedSpreads[0];
    const pxW = first.originalDimensions?.width || first.spreadWidth;
    const pxH = first.originalDimensions?.height || first.spreadHeight;

    if (!pxW || !pxH) {
      alert('Image dimension metadata not found on uploaded spread.');
      return;
    }

    const detected = detectDimensionsFromPixels(pxW, pxH, currentUnit);
    setSelectedPreset('custom');
    onChange(detected);
  };

  const singleRatio = (currentPageW / currentPageH).toFixed(2);
  const spreadRatio = ((currentPageW * 2) / currentPageH).toFixed(2);

  return (
    <div
      style={{
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sliders size={16} color="var(--color-gold)" />
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Album Dimensions</span>
        </div>

        {uploadedSpreads.length > 0 && (
          <button
            type="button"
            className="btn-secondary"
            onClick={handleAutoDetect}
            style={{ padding: '4px 8px', fontSize: '0.75rem', gap: '4px' }}
            title="Auto-detect from uploaded photo dimensions"
          >
            <Sparkles size={12} color="var(--color-gold)" />
            <span>Auto-Detect</span>
          </button>
        )}
      </div>

      {/* Preset Dropdown */}
      <div className="form-group">
        <label className="form-label" style={{ fontSize: '0.72rem' }}>
          Standard Studio Size
        </label>
        <select
          className="form-input"
          value={selectedPreset}
          onChange={(e) => handlePresetSelect(e.target.value)}
          style={{ fontSize: '0.85rem', padding: '8px 10px' }}
        >
          {STANDARD_ALBUM_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Units Switcher */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <label className="form-label" style={{ fontSize: '0.72rem' }}>
          Measurement Unit
        </label>
        <div style={{ display: 'flex', gap: '6px' }}>
          {UNITS.map((u) => (
            <button
              key={u.id}
              type="button"
              className={currentUnit === u.id ? 'btn-primary' : 'btn-secondary'}
              onClick={() => handleUnitChange(u.id)}
              style={{
                flex: 1,
                padding: '5px 0',
                fontSize: '0.75rem',
                justifyContent: 'center',
              }}
            >
              {u.id.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Width and Height Inputs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div className="form-group">
          <label className="form-label" style={{ fontSize: '0.72rem' }}>
            Page Width ({currentUnit})
          </label>
          <input
            type="number"
            step={currentUnit === 'px' ? '1' : '0.1'}
            className="form-input"
            value={currentPageW}
            onChange={(e) => handleCustomDimensionChange('width', e.target.value)}
            style={{ fontSize: '0.88rem', padding: '8px 10px' }}
          />
        </div>

        <div className="form-group">
          <label className="form-label" style={{ fontSize: '0.72rem' }}>
            Page Height ({currentUnit})
          </label>
          <input
            type="number"
            step={currentUnit === 'px' ? '1' : '0.1'}
            className="form-input"
            value={currentPageH}
            onChange={(e) => handleCustomDimensionChange('height', e.target.value)}
            style={{ fontSize: '0.88rem', padding: '8px 10px' }}
          />
        </div>
      </div>

      {/* Real-time Aspect Ratio Summary Badge */}
      <div
        style={{
          background: 'var(--color-bg-elevated)',
          padding: '8px 10px',
          borderRadius: '4px',
          fontSize: '0.75rem',
          color: 'var(--color-text-secondary)',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        }}
      >
        <div>
          <strong style={{ color: 'var(--color-text-primary)' }}>Single Page:</strong>{' '}
          {currentPageW} × {currentPageH} {currentUnit} ({singleRatio}:1)
        </div>
        <div>
          <strong style={{ color: 'var(--color-gold)' }}>Full Spread:</strong>{' '}
          {currentUnit === 'px' ? currentPageW * 2 : (currentPageW * 2).toFixed(1)} × {currentPageH}{' '}
          {currentUnit} ({spreadRatio}:1)
        </div>
      </div>
    </div>
  );
}
