# Digital Wedding Album — Standalone Web Application MVP

An interactive, responsive digital wedding photobook application designed for photography studios and couples. The primary product experience faithfully recreates the physical feel of turning the pages of a luxury printed wedding album with realistic 3D paper curl, natural perspective lighting, spine depth, and crisp high-resolution photography.

---

## 📖 Key Features & Architecture

### 1. Realistic Photobook Engine (`react-pageflip` & `page-flip`)
- **Authentic Paper Turning**: Page curl follows mouse drag and touch gestures with dynamic paper stiffness and shadow gradients.
- **Continuous Facing Spreads**: Full-resolution double-page spreads are split into left and right facing page surfaces with zero seam distortion.
- **Center Spine Crease**: Realistic inner gutter binding shadow mimics physical album binding.
- **Hardcover Presentation**: Separate front and back luxury buckram/leather hardcover with gold-foil stamped lettering (`data-density="hard"`).
- **Responsive Modes**:
  - *Desktop & Tablet*: Two-page landscape panorama.
  - *Mobile Landscape*: Full two-page spread.
  - *Mobile Portrait*: Adaptive single-page layout with a subtle orientation recommendation banner to rotate for double-page view.

### 2. High-Performance Memory Management (100+ Spreads Scalable)
- **Active Windowing**: In albums with 100+ spreads (200+ pages), only the current spread, previous spread, and adjacent 2 spreads are loaded at full resolution.
- **96%+ DOM Memory Savings**: Off-screen spreads are unmounted or rendered with lightweight placeholders, preventing memory spikes or mobile browser tab crashes.
- **Predictive Preloading**: Adjacent spreads are quietly preloaded in the background for zero-latency page flips.
- **Subtle Audio Synthesis**: Optional Web Audio API paper friction/rustle sound with a mute toggle.

### 3. Sharp Batch Image Processing Pipeline
- **Non-Destructive**: Original high-resolution JPEGs are preserved in `originals/`.
- **Automatic Slicing**: Splits wide double-page spreads into left and right page assets.
- **Multi-Resolution WebP**:
  - High-res preview: ~2400–2800px wide.
  - Individual pages: ~1200–1400px wide (85% WebP quality).
  - Responsive thumbnails: ~400–600px wide (75% WebP quality).
- **Validation**: Checks dimensions, detects aspect ratios, validates image headers, and deduplicates identical spreads using cryptographic content hashing.
- **Automatic Manifest**: Outputs `manifest.json` with page sequence numbers (`pageStart`, `pageEnd`).

### 4. Studio Admin & QR Code Publishing
- **Studio Dashboard**: Overview of photobooks, active spreads, and published editions.
- **Spread Ordering**: Drag-and-drop or one-click arrow reordering of double-page spreads with automatic sequence recalculation.
- **In-Browser Upload**: Bulk dropzone with client-side canvas preview slicing.
- **Dynamic QR Code Generation**:
  - Downloadable **PNG** (600×600px) for digital sharing.
  - Downloadable **Vector SVG** for physical print materials (wedding gift boxes, cards, acrylic sleeves).
  - Hash-based public sharing URLs (e.g. `#/a/wedding-demo`) for 100% static hosting compatibility.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend Framework** | React 18, Vite |
| **Routing** | React Router 6 (`HashRouter` for GitHub Pages static compatibility) |
| **Page-Turning Engine** | `page-flip` / `react-pageflip` (3D canvas physics, paper curl, shadows) |
| **QR Code Engine** | `qrcode` (PNG data URL + Vector SVG generation) |
| **Icons & Design** | `lucide-react`, Google Fonts (Cormorant Garamond, Plus Jakarta Sans) |
| **Image Pipeline** | `sharp` (Node.js WebP derivatives, thumbnails, left/right page splitting) |
| **Audio** | Native Web Audio API (procedural paper rustle synthesis) |

---

## 🚀 Quick Start & Local Development

### Prerequisites
- Node.js `v18+` or `v20+`
- npm `v9+` or `v10+`

### 1. Installation
Clone or navigate to the project directory and install dependencies:
```bash
npm install
```

### 2. Generate Demo Album (Includes 5 Sample Spreads or 100+ Spreads)
Generate the baseline sample spreads and run them through the Sharp processing pipeline:
```bash
# Generate and process 5 sample spreads:
node scripts/generate-demo-album.js 5

# Or run the Phase 4 100+ spreads performance test:
node scripts/test-100-spreads.js
```

### 3. Run Development Server
Start the local Vite dev server:
```bash
npm run dev
```
Open your browser to:
- **Client Landing Screen**: `http://localhost:3000/#/`
- **Mobile Photobook Reader**: `http://localhost:3000/#/a/wedding-demo`
- **Studio Admin Portal**: `http://localhost:3000/#/admin`

### 4. Production Build
Create an optimized production bundle:
```bash
npm run build
```
Preview the production build locally:
```bash
npm run preview
```

---

## 📸 Processing Your Studio's Wedding Spreads

To process custom high-resolution wedding spreads for an album:

1. Place your double-page spread JPEG files (e.g., `spread-001.jpg`, `spread-002.jpg`) and optional `cover.jpg` into an input folder, for example `my-wedding-spreads/`.
2. Run the batch image processing CLI:
   ```bash
   node scripts/process-spreads.js ./my-wedding-spreads ./public/albums/my-album-id
   ```
3. The script will:
   - Verify image dimensions and aspect ratios.
   - Guard against duplicate files.
   - Preserve original JPEGs in `./public/albums/my-album-id/originals/`.
   - Generate WebP spreads and left/right page previews in `./public/albums/my-album-id/previews/`.
   - Generate responsive thumbnails in `./public/albums/my-album-id/thumbnails/`.
   - Write `./public/albums/my-album-id/manifest.json`.

---

## 🌐 Deploying to GitHub Pages

The application is architected with relative paths (`./`) and `HashRouter` (`#/a/:id`) so it can be hosted on GitHub Pages or any static CDN with zero server-side rewrites:

1. In `vite.config.js`, ensure `base: './'` is set (already configured).
2. Build the production output:
   ```bash
   npm run build
   ```
3. Push the `dist/` directory to your repository's `gh-pages` branch, or configure GitHub Actions:
   ```yaml
   name: Deploy Digital Wedding Album
   on:
     push:
       branches: [ main ]
   jobs:
     deploy:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: 20
         - run: npm install
         - run: node scripts/generate-demo-album.js 5
         - run: npm run build
         - uses: peaceiris/actions-gh-pages@v3
           with:
             github_token: ${{ secrets.GITHUB_TOKEN }}
             publish_dir: ./dist
   ```

---

## 🔒 Security & Privacy Boundaries

As defined in the project brief:
- **No Path Leaks**: Public album manifests reference only derivative WebP previews; original JPEG filesystem locations are isolated.
- **Non-Sequential IDs**: New albums generated in the studio use randomized, non-sequential slugs (`couple-name-xxxxxx`).
- **Client Route Separation**: Client readers (`#/a/:id`) require no registration, no backend tokens, and omit admin controls or image downloads.
- **Extensible Architecture**: Data access is centralized in `src/services/albumStorage.js`, allowing a future Spring Boot backend and private S3-compatible cloud storage to be connected without refactoring UI components.
