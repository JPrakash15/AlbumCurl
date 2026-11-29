import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  BookOpen,
  Eye,
  Share2,
  Edit,
  Trash2,
  Calendar,
  Layers,
  Sparkles,
  Search,
  ExternalLink,
} from 'lucide-react';
import {
  fetchAllAlbums,
  createAlbum,
  deleteAlbum,
  getPublicAlbumUrl,
} from '../../services/albumStorage';
import { PublishModal } from '../publishing/PublishModal';

export function AdminDashboard() {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activePublishAlbum, setActivePublishAlbum] = useState(null);

  // New Album Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCouple, setNewCouple] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);

  const navigate = useNavigate();

  const loadAlbums = () => {
    setLoading(true);
    fetchAllAlbums()
      .then((data) => {
        setAlbums(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load albums:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadAlbums();
  }, []);

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCouple.trim()) return;

    const created = await createAlbum({
      title: newTitle.trim(),
      coupleNames: newCouple.trim(),
      eventDate: newDate,
    });

    setIsCreateModalOpen(false);
    setNewTitle('');
    setNewCouple('');
    navigate(`/admin/albums/${created.albumId}`);
  };

  const handleDelete = async (albumId, e) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this album? This cannot be undone.')) {
      await deleteAlbum(albumId);
      loadAlbums();
    }
  };

  const resolveThumb = (album) => {
    const thumb = album.coverThumbnail || album.cover;
    if (!thumb) return '';
    if (thumb.startsWith('http') || thumb.startsWith('data:')) return thumb;
    return `./albums/${album.albumId}/${thumb}`;
  };

  const filteredAlbums = albums.filter((a) => {
    const q = searchQuery.toLowerCase();
    return (
      (a.title && a.title.toLowerCase().includes(q)) ||
      (a.coupleNames && a.coupleNames.toLowerCase().includes(q)) ||
      (a.albumId && a.albumId.toLowerCase().includes(q))
    );
  });

  const totalSpreadsCount = albums.reduce((acc, a) => acc + (a.totalSpreads || 0), 0);
  const publishedCount = albums.filter((a) => a.status === 'published').length;

  return (
    <div className="admin-content">
      {/* Top Banner / Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '28px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h1 className="editorial-title" style={{ fontSize: '1.8rem', marginBottom: '4px' }}>
            STUDIO ALBUM REGISTRY
          </h1>
          <p className="editorial-subtitle" style={{ color: 'var(--color-gold)' }}>
            Curate, sequence and publish realistic wedding photobooks
          </p>
        </div>

        <button className="btn-primary" onClick={() => setIsCreateModalOpen(true)}>
          <Plus size={18} />
          <span>Create New Wedding Album</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="metrics-row">
        <div className="metric-card">
          <span className="metric-label">Active Albums</span>
          <span className="metric-value">{albums.length}</span>
          <span className="metric-trend">Digital Photobook Editions</span>
        </div>

        <div className="metric-card">
          <span className="metric-label">Total Spreads</span>
          <span className="metric-value">{totalSpreadsCount}</span>
          <span className="metric-trend">{totalSpreadsCount * 2} Individual Facing Pages</span>
        </div>

        <div className="metric-card">
          <span className="metric-label">Published with QR</span>
          <span className="metric-value">{publishedCount}</span>
          <span className="metric-trend" style={{ color: 'var(--color-success)' }}>
            Ready for Mobile Camera Scan
          </span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            padding: '8px 14px',
            minWidth: '280px',
          }}
        >
          <Search size={16} color="var(--color-text-tertiary)" />
          <input
            type="text"
            placeholder="Search by couple or album title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-primary)',
              width: '100%',
              fontSize: '0.88rem',
            }}
          />
        </div>

        <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
          Showing {filteredAlbums.length} of {albums.length} albums
        </span>
      </div>

      {/* Albums Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px' }}>
          <div className="page-spinner" />
        </div>
      ) : filteredAlbums.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '60px',
            background: 'var(--color-bg-card)',
            border: '1px dashed var(--color-border)',
            borderRadius: '12px',
          }}
        >
          <BookOpen size={48} color="var(--color-gold)" style={{ margin: '0 auto 16px' }} />
          <h3 className="editorial-title" style={{ fontSize: '1.2rem', marginBottom: '8px' }}>
            No Albums Found
          </h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
            Create your first wedding album or upload double-page spreads.
          </p>
          <button className="btn-primary" onClick={() => setIsCreateModalOpen(true)}>
            <Plus size={16} />
            <span>Create Wedding Album</span>
          </button>
        </div>
      ) : (
        <div className="albums-grid">
          {filteredAlbums.map((album) => {
            const thumbUrl = resolveThumb(album);
            const isPublished = album.status === 'published';

            return (
              <div key={album.albumId} className="album-card">
                <div className="album-card-cover">
                  {thumbUrl ? (
                    <img src={thumbUrl} alt={album.title} loading="lazy" />
                  ) : (
                    <div
                      style={{
                        height: '100%',
                        background: '#161412',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--color-gold)',
                      }}
                    >
                      <BookOpen size={40} />
                    </div>
                  )}

                  <span className={`album-status-badge ${isPublished ? 'published' : 'draft'}`}>
                    {isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>

                <div className="album-card-body">
                  <h3 className="album-card-title">{album.title}</h3>
                  <span className="album-card-couple">{album.coupleNames}</span>

                  <div className="album-card-meta">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Layers size={14} />
                      {album.totalSpreads || 0} Spreads ({album.totalPages || (album.totalSpreads || 0) * 2} Pages)
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={14} />
                      {album.eventDate || '2026-11-18'}
                    </span>
                  </div>
                </div>

                <div className="album-card-footer">
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn-secondary"
                      onClick={() => window.open(`#/a/${album.albumId}`, '_blank')}
                      title="Open Book Reader"
                      style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                    >
                      <Eye size={14} />
                      <span>Reader</span>
                    </button>

                    <button
                      className="btn-secondary"
                      onClick={() => setActivePublishAlbum(album)}
                      title="Generate QR &amp; Share"
                      style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                    >
                      <Share2 size={14} />
                      <span>QR Code</span>
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      className="order-btn"
                      onClick={() => navigate(`/admin/albums/${album.albumId}`)}
                      title="Edit Album Spreads"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      className="order-btn"
                      style={{ color: 'var(--color-error)' }}
                      onClick={(e) => handleDelete(album.albumId, e)}
                      title="Delete Album"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Album Modal Dialog */}
      {isCreateModalOpen && (
        <div className="modal-overlay" onClick={() => setIsCreateModalOpen(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleCreateAlbum}>
              <div className="modal-header">
                <h3 className="modal-title">Create Digital Wedding Album</h3>
              </div>

              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Album Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Elena &amp; Alexander — The Wedding Edition"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Couple Names</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newCouple}
                    onChange={(e) => setNewCouple(e.target.value)}
                    placeholder="e.g. Elena &amp; Alexander"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Wedding / Event Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <span>Create &amp; Upload Spreads</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Publish & QR Code Dialog */}
      <PublishModal
        album={activePublishAlbum}
        isOpen={Boolean(activePublishAlbum)}
        onClose={() => setActivePublishAlbum(null)}
        onAlbumPublished={(updated) => {
          loadAlbums();
          setActivePublishAlbum(updated);
        }}
      />
    </div>
  );
}
