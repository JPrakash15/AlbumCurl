/**
 * Digital Wedding Album — Storage Service
 * Manages album manifests, IndexedDB persistence (for large image data),
 * localStorage synchronization, static manifest loading, and public sharing URLs.
 */

import {
  idbSaveAlbum,
  idbGetAlbum,
  idbGetAllAlbums,
  idbDeleteAlbum,
} from './dbStorage';

const STORAGE_KEY = 'dwa_custom_albums_meta_v1';

export function getPublicAlbumUrl(albumId) {
  const origin = window.location.origin;
  const pathname = window.location.pathname.replace(/\/$/, '');
  return `${origin}${pathname}/#/a/${albumId}`;
}

/**
 * Fetch all albums: merges static demo photobooks with custom IndexedDB & localStorage albums.
 */
export async function fetchAllAlbums() {
  let demoAlbums = [];
  try {
    const res = await fetch('./albums/index.json');
    if (res.ok) {
      demoAlbums = await res.json();
    }
  } catch (err) {
    console.warn('Could not fetch static demo albums:', err);
  }

  // 1. Fetch custom albums from IndexedDB (contains full images & spreads)
  let idbAlbums = [];
  try {
    idbAlbums = await idbGetAllAlbums();
  } catch (err) {
    console.warn('Could not fetch from IndexedDB:', err);
  }

  // 2. Fallback to localStorage metadata
  const localMetaAlbums = getLocalAlbumsMeta();

  // Combine and deduplicate
  const map = new Map();

  // Add demo albums first
  demoAlbums.forEach((a) => map.set(a.albumId, a));

  // Add localStorage metadata
  localMetaAlbums.forEach((a) => {
    if (!map.has(a.albumId)) {
      map.set(a.albumId, a);
    }
  });

  // Override/enrich with IndexedDB albums
  idbAlbums.forEach((a) => {
    map.set(a.albumId, {
      ...map.get(a.albumId),
      ...a,
    });
  });

  return Array.from(map.values());
}

/**
 * Fetch a specific album manifest:
 * 1. Checks IndexedDB (holds full high-res client spreads without quota limit)
 * 2. Checks localStorage metadata
 * 3. Falls back to static asset folder (e.g. ./albums/wedding-demo/manifest.json)
 */
export async function fetchAlbumManifest(albumId) {
  // 1. Check IndexedDB first
  try {
    const idbAlbum = await idbGetAlbum(albumId);
    if (idbAlbum) {
      return idbAlbum;
    }
  } catch (e) {
    console.warn('Error reading from IndexedDB:', e);
  }

  // 2. Check localStorage metadata
  const localMetaAlbums = getLocalAlbumsMeta();
  const localMatch = localMetaAlbums.find((a) => a.albumId === albumId);
  if (localMatch && localMatch.spreads && localMatch.spreads.length > 0) {
    return localMatch;
  }

  // 3. Fallback to static asset directory
  try {
    const res = await fetch(`./albums/${albumId}/manifest.json`);
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn(`Failed fetching static manifest for ${albumId}:`, err);
  }

  if (localMatch) {
    return localMatch;
  }

  throw new Error(`Album "${albumId}" was not found or has no manifest.`);
}

/**
 * Internal: LocalStorage metadata (keeps lightweight info without large image strings to avoid 5MB quota)
 */
export function getLocalAlbumsMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed reading albums metadata from localStorage', e);
    return [];
  }
}

export function saveLocalAlbumsMeta(albums) {
  try {
    // Strip heavy base64 image data from spreads before saving to localStorage
    const lightweight = albums.map((a) => ({
      albumId: a.albumId,
      title: a.title,
      coupleNames: a.coupleNames,
      eventDate: a.eventDate,
      createdAt: a.createdAt,
      status: a.status,
      totalSpreads: a.totalSpreads || (a.spreads ? a.spreads.length : 0),
      totalPages: a.totalPages || (a.spreads ? a.spreads.length * 2 : 0),
      coverThumbnail: a.coverThumbnail?.length < 1000 ? a.coverThumbnail : null,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lightweight));
  } catch (e) {
    console.warn('LocalStorage meta write warning:', e);
  }
}

/**
 * Create a new album
 */
export async function createAlbum({ title, coupleNames, eventDate, coverUrl = null }) {
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const albumId = `${coupleNames.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomSuffix}`;

  const newAlbum = {
    albumId,
    title,
    coupleNames,
    eventDate: eventDate || new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString(),
    status: 'draft',
    cover: coverUrl || 'cover.webp',
    coverThumbnail: coverUrl || 'cover-thumb.webp',
    backCover: 'back-cover.webp',
    totalSpreads: 0,
    totalPages: 0,
    spreads: [],
  };

  // Save to IndexedDB
  await idbSaveAlbum(newAlbum);

  // Sync to localStorage metadata
  const meta = getLocalAlbumsMeta();
  meta.unshift(newAlbum);
  saveLocalAlbumsMeta(meta);

  return newAlbum;
}

/**
 * Update album (saves full spreads and photos into IndexedDB)
 */
export async function updateAlbum(albumId, updates) {
  // Read existing
  let existing = await idbGetAlbum(albumId);
  if (!existing) {
    const metaList = getLocalAlbumsMeta();
    existing = metaList.find((a) => a.albumId === albumId) || { albumId };
  }

  const updatedAlbum = {
    ...existing,
    ...updates,
    albumId,
    totalSpreads: updates.spreads ? updates.spreads.length : (existing.totalSpreads || 0),
    totalPages: updates.spreads ? updates.spreads.length * 2 : (existing.totalPages || 0),
    updatedAt: new Date().toISOString(),
  };

  // Persist full album with high-res photos to IndexedDB (multi-gigabyte storage)
  await idbSaveAlbum(updatedAlbum);

  // Update lightweight metadata in localStorage
  const metaList = getLocalAlbumsMeta();
  const idx = metaList.findIndex((a) => a.albumId === albumId);
  if (idx === -1) {
    metaList.unshift(updatedAlbum);
  } else {
    metaList[idx] = { ...metaList[idx], ...updatedAlbum };
  }
  saveLocalAlbumsMeta(metaList);

  return updatedAlbum;
}

/**
 * Delete album
 */
export async function deleteAlbum(albumId) {
  await idbDeleteAlbum(albumId);
  const metaList = getLocalAlbumsMeta().filter((a) => a.albumId !== albumId);
  saveLocalAlbumsMeta(metaList);
  return metaList;
}

/**
 * Mark album as published
 */
export async function publishAlbum(albumId) {
  return await updateAlbum(albumId, {
    status: 'published',
    publishedAt: new Date().toISOString(),
  });
}
