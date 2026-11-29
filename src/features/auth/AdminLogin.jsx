import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

export function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState('studio@atelierweddings.com');
  const [password, setPassword] = useState('••••••••••••');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onLogin) onLogin();
    navigate('/admin');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at 50% 30%, #1a1e26 0%, #0c0e12 100%)',
        padding: '24px',
      }}
    >
      <div
        style={{
          maxWidth: '420px',
          width: '100%',
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: '16px',
          padding: '40px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: 'var(--color-gold-glow)',
              border: '1px solid var(--color-border-gold)',
              color: 'var(--color-gold)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
            }}
          >
            <BookOpen size={28} />
          </div>
          <h1 className="editorial-title" style={{ fontSize: '1.5rem', marginBottom: '6px' }}>
            ATELIER STUDIO
          </h1>
          <p className="editorial-subtitle" style={{ fontSize: '0.95rem', color: 'var(--color-text-secondary)' }}>
            Digital Wedding Album Management
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="form-group">
            <label className="form-label">Studio Account</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.75rem',
              color: 'var(--color-text-tertiary)',
            }}
          >
            <ShieldCheck size={14} color="var(--color-gold)" />
            <span>Standalone Studio Admin Access (MVP Mode)</span>
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', justifyContent: 'center', marginTop: '12px', padding: '12px' }}
          >
            <span>Sign In to Studio Portal</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ marginTop: '28px', textAlign: 'center' }}>
          <a
            href="#/a/wedding-demo"
            style={{
              fontSize: '0.85rem',
              color: 'var(--color-gold)',
              letterSpacing: '0.04em',
              textDecoration: 'underline',
            }}
          >
            Explore Client Reader Demo directly →
          </a>
        </div>
      </div>
    </div>
  );
}
