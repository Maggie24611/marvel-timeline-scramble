# MARVEL TIMELINE SCRAMBLE — REBUILD THE MULTIVERSE

An interactive, cinematic Marvel Cinematic Universe (MCU) timeline reconstruction game built for live college hackathon nights.

## Features
- **Cinematic Multiverse UI**: Glassmorphism metallic cards, animated cosmic particle field, rotating portal rings, Framer Motion transitions, and `@dnd-kit` drag-and-drop (desktop pointer, mobile touch, keyboard + quick swap controls).
- **Verified MCU Dataset (49 Releases)**: Exact original theatrical & Disney+ release dates (`YYYY-MM-DD`) across Phases 1–5 (`Infinity Saga` & `Multiverse Saga`), sorting accurately even when multiple titles share the same year.
- **4 Configurable Game Modes**:
  1. **Infinity Saga**
  2. **Multiverse Saga**
  3. **Complete MCU Timeline**
  4. **Mystery Challenge** (Easy / Medium / Hard)
- **Server-Side Scoring & Security**:
  - `+10` pts per correct slot
  - `+30` pts bonus for 100% accurate timeline
  - `+15` pts speed bonus for 100% accurate completion within 3 minutes (admin toggleable)
  - `+10` pts per correctly placed tie-breaker title
  - Release dates are never sent to the client before submission.
  - Duplicate participant IDs blocked; multiple submissions rejected; draft progress auto-saved across refreshes.
- **Live Leaderboard & Projector Mode**: Auto-updates via WebSockets with Gold/Silver/Bronze podium and `?projector=1` full-screen mode.
- **Password-Protected TVA Admin Dashboard** (`/admin`): Event state control (Lobby / Active / Paused / Ended), timer & countdown config, mode/difficulty/card-count, catalog CRUD, participant timeline inspection & attempt reset, CSV export, and leaderboard reset.

## Quick Start (Local)
By default (`DB_MODE=auto`), the server uses Node's built-in persistent SQLite (`server/data/multiverse.db`) if Supabase keys are not set, so you can run the entire app immediately:

```bash
cp .env.example .env
npm install
npm --prefix server install
npm --prefix client install
npm run dev
```

- **Frontend**: `http://localhost:5173`
- **Backend + WebSockets**: `http://localhost:3001`
- **Default Admin Password**: `tva-multiverse-admin` (set via `ADMIN_PASSWORD` in `.env`)

## Supabase PostgreSQL Setup
1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
2. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (and `SUPABASE_ANON_KEY`) to `.env` (or Render/Railway environment variables).
3. On startup, the backend automatically seeds the verified 49-title MCU catalog if `titles` is empty.

## Deployment
- **Frontend (Vercel)**: Connect repo, use root `vercel.json`, set `VITE_API_URL` and `VITE_WS_URL` to your deployed backend URL.
- **Backend (Render / Railway)**: Start command `npm --prefix server start`, set `PORT`, `CLIENT_URL`, `ADMIN_PASSWORD`, `AUTH_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
