# Copeak Journey

Standalone solo integration of the original TimePalette JourneyBoard and JourneyAtlas (upstream commit `65d89e7`). The built page is served at `/journey/index.html`; it uses the existing Copeak rewards storage and preserves World Collection.

Build from this directory with `npm install` and `npm run build` (Node 24). Run `npm test` for economy, persistence and reading matching checks. The map, dice animation, routes, vehicle controls and theme are reused from TimePalette. City reading and comprehension questions are original Copeak content.
