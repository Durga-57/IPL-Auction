# IPL Auction Web Application

Real-time IPL-style auction web app with synchronized Admin Panel and Display Screen.

## Features
- Shared real-time state between /admin and /display.
- Preloaded players from JSON dataset on startup.
- Official IPL team list with purse tracking and squads.
- Deterministic bidding logic with strict increment rules.
- 5-second countdown controlled by the admin.
- SOLD / UNSOLD outcomes with audio tone cues.

## Project Structure
- server.js: Express + Socket.IO server with shared auction state.
- data/players.json: Preloaded players dataset.
- public/admin.html: Admin panel UI.
- public/display.html: Projector display UI.

## Run
1. Install dependencies:
   - `npm install`
2. Start the server:
   - `npm run start`
3. Open the Admin Panel at route /admin and the Display Screen at route /display on the running server.

## Notes
- Player and team images are placeholders. Replace URLs in data/players.json and logo assets in public/assets/logos with official images as needed.
- Optional: run `npm run resolve-images` to populate player image URLs using Wikipedia summaries (requires Node.js 18+ and internet access).
- The dataset in data/players.json is sample data. Replace with the full festival dataset.
- Audio cues use Web Audio tones; no external media files are required.
