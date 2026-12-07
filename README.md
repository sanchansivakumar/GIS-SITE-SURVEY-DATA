# Planner Field Survey

A responsive, offline-first Progressive Web App for planners to collect geotagged site observations, photographs and planning details in the field.

## Implemented in this repository

- Responsive React + TypeScript + Vite application for mobile and desktop
- Site survey creation, editing, detail view and deletion
- Browser GPS capture (latitude, longitude and reported accuracy)
- Photograph capture/upload using the device camera or file picker
- Local offline record storage using IndexedDB
- Survey inventory search and category filtering
- Leaflet map displaying saved GPS points
- Photo gallery
- CSV export of filtered survey records
- PWA service-worker registration and installable-app foundation

## Important data and privacy limitations

- Survey records and photos are stored in the current browser/device's IndexedDB. They are not automatically shared with another device or user.
- Clearing browser site data may delete locally stored records. Export backups regularly.
- GPS and camera permissions require HTTPS (or localhost for development).
- The Leaflet basemap uses online OpenStreetMap tiles. The survey records can be viewed offline, but map tiles are not currently downloaded/cached for offline use. Do not bulk-download tiles from the public OSM tile server.
- Cloud sync, user authentication, team roles, public read-only portal, cloud backup, conflict resolution, PDF reports and GeoPackage export are not yet implemented.
- Do not treat a public website as permission for public editing. Add authentication and server-side access policies before collecting sensitive or official field data.
- This is an initial working implementation, not yet a production-ready multi-user survey platform.

## Run locally (Windows)

1. Install Node.js LTS: https://nodejs.org/
2. Download or clone this repository.
3. Open PowerShell or the VS Code terminal in the project folder.
4. Run:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite (usually http://localhost:5173).

To test a production build:

```bash
npm run build
npm run preview
```

If PowerShell blocks `npm.ps1`, use `npm.cmd install`, `npm.cmd run dev`, or open Command Prompt.

## Deploy the website using Vercel

1. Open https://vercel.com/ and sign in with GitHub.
2. Choose **Add New → Project**.
3. Import `sanchansivakumar/GIS-SITE-SURVEY-DATA`.
4. Set Framework Preset to **Vite**.
5. Set Root Directory to `./`.
6. Build Command: `npm run build`.
7. Output Directory: `dist`.
8. Install Command: `npm install`.
9. Click **Deploy**.
10. When the build succeeds, Vercel displays the public HTTPS website URL. Open it on your phone and allow camera/location permissions.

Future commits pushed to the connected GitHub branch will trigger new deployments.

## Install on a phone

After deployment:
1. Open the HTTPS Vercel website in Chrome on Android.
2. Allow location and camera permissions when prompted.
3. Use the browser menu and choose **Install app** or **Add to Home screen** (wording varies).
4. Launch the installed app from the home screen.

On iPhone, open in Safari and use Share → Add to Home Screen.

## Recommended next development milestones

1. Supabase authentication and surveyor/admin roles.
2. Cloud database and private photo storage with row-level security.
3. Safe offline-to-cloud synchronisation and conflict handling.
4. Public read-only project dashboards and sharing controls.
5. Configurable planning survey forms and project/site boundaries.
6. PDF field reports, Excel export, GeoJSON and GeoPackage export.
7. Offline basemap area packages and QGIS integration.

Never put a Supabase service-role key or other server secret in browser code.
