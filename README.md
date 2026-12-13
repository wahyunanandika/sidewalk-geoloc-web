# Web app

React + Vite + Leaflet frontend for Sidewalk Obstacle Geolocation. Processing runs on a Hugging Face ZeroGPU Space
(`../space-api`), called through `@gradio/client`.

Configuration (backend Space name, optional ArcGIS key) is in `public/config.js`.

Run locally: `npm install` then `npm run dev`. Build: `npm run build` (output in `dist/`).

Deploy on Netlify: base directory `web`, build command `npm run build`, publish directory `web/dist`.
