# Planner Field Survey

An offline-capable Progressive Web App starter for planners to record geotagged site observations.

## Current starter features
- Responsive mobile and desktop interface
- GPS capture with accuracy reading (browser permission required)
- Site survey form and photo attachment
- Offline-first local storage using IndexedDB (Dexie)
- Interactive Leaflet map with survey markers
- Searchable local inventory
- CSV, GeoJSON and Shapefile ZIP export
- Optional Supabase sync scaffold

## Important current limitations
1. **GeoPackage export is not implemented in this starter.** GeoJSON and Shapefile ZIP are available now. GeoPackage needs a dedicated browser-compatible SQLite/GeoPackage writer or a small server-side export service; this is the next development milestone.
2. The current map uses OpenStreetMap online tiles. Survey records work offline, but the basemap itself may not be available offline until tile caching/region download is implemented. Do not bulk-download tiles from the public OSM tile server.
3. The starter's cloud sync writes survey attributes and photo files, but public cloud browsing, cloud-to-device download, user authentication, conflict resolution and edit permissions still need to be completed before production.
4. Public viewing should not mean public editing. Recommended production setup: anyone can read approved survey records; only authenticated surveyors/admins can create, edit or delete. Never put a Supabase service-role key in browser code.
5. Browser camera/GPS access requires HTTPS (localhost is allowed for development). On mobile, open the deployed HTTPS site and grant location/camera permissions.

## 1. Run locally
Install Node.js LTS, then in this folder:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

To test a production build:

```bash
npm run build
npm run preview
```

## 2. Put the project on GitHub
1. Create a GitHub account if needed.
2. Create a new repository named `planner-field-survey`.
3. Keep it **Private** while developing if field records may contain sensitive information.
4. In a terminal opened inside this project folder:

```bash
git init
git add .
git commit -m "Initial Planner Field Survey app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/planner-field-survey.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username.

## 3. Deploy on Vercel
1. Sign in to Vercel using GitHub.
2. Import `planner-field-survey`.
3. Framework preset: Vite.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Deploy. Vercel will provide an HTTPS URL and redeploy after future GitHub pushes.

## 4. Optional Supabase setup
1. Create a Supabase project.
2. In SQL Editor, run the SQL in `supabase/schema.sql`.
3. Create a Storage bucket named `survey-photos` and set it to private initially.
4. Copy the project URL and anon/public key into a local `.env` file using `.env.example`.
5. Restart `npm run dev`.

**Do not make the bucket public or enable anonymous writes until the access policies and moderation workflow are reviewed.** This starter is not yet a production-ready public data portal.

## 5. Suggested next milestones
- Add login and roles (admin, surveyor, public viewer)
- Finish safe cloud sync and public map query
- Add editing and audit history
- Add GeoPackage export and QGIS-ready field definitions
- Add offline basemap area packages
- Add project/site boundaries and line/polygon observations
- Add survey forms configurable by project
- Add PDF field reports and photo metadata
