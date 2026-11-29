import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ClientLandingPage } from '../pages/ClientLandingPage';
import { ClientScanPage } from '../pages/ClientScanPage';
import { AlbumReader } from '../features/reader/AlbumReader';
import { AdminLogin } from '../features/auth/AdminLogin';
import { AdminPage } from '../pages/AdminPage';
import { AdminDashboard } from '../features/dashboard/AdminDashboard';
import { AlbumEditor } from '../features/albums/AlbumEditor';

export function App() {
  return (
    <HashRouter>
      <Routes>
        {/* Client Landing Screen */}
        <Route path="/" element={<ClientLandingPage />} />

        {/* Client QR Code Scanning Interface */}
        <Route path="/scan" element={<ClientScanPage />} />

        {/* Client Mobile & Desktop Photobook Reader (opened by QR scan) */}
        <Route path="/a/:id" element={<AlbumReader />} />

        {/* Studio Admin Portal */}
        <Route path="/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminPage />}>
          <Route index element={<AdminDashboard />} />
          <Route path="albums/:id" element={<AlbumEditor />} />
        </Route>

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
