# Bookkeeper Frontend (tes-app)

React + Vite UI for the Bookkeeper API.

## Setup
```bash
cd tes-app
npm install
```

## Configure API base
- Create `.env` (copy from `.env.example`) and set:
```
VITE_API_BASE=https://your-api-host.example.com
```
- On production builds, ensure `VITE_API_BASE` points to the deployed API. If not set, the UI will call the same origin as the served page.

## Run (dev)
```bash
npm run dev
# Visit the URL printed by Vite; API calls go to VITE_API_BASE
```

## Build (production)
```bash
npm run build
npm run preview   # optional local preview
```
Deploy the `dist/` folder to your static host/CDN. API calls will use `VITE_API_BASE` configured at build time (or the current page origin if not set).
