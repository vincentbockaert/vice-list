# VICE LIST — GTA 6 Styled Mission Tracker

A Todoist-style task manager reimagined in a **GTA 6 / Vice City (Leonida)** neon-noir aesthetic. Turn everyday errands, work deadlines, and personal goals into missions with Wanted Star priorities, real-world map blips, GPS routing, GTA 6 character avatars, and 4-phase `"X will appreciate this."` crew reputation progression.

<!-- SHOWCASE:START -->

![Today's Runs & Leonida HUD](docs/showcase/01-today-runs.png)
*GTA 6 / Vice City inspired mission tracker featuring Wanted Star priorities, subtasks, contact appreciation badges, Player Profile card, and a live corner GPS Radar widget.*

## Showcase & UI Overview

> Auto-generated via `npm run showcase` against an isolated SQLite database. Every state below is captured deterministically for both documentation and visual UI review.

### Mission Passed & Phase-Up HUD *(Gamification & HUD)*

Completing a mission for The Boss triggers the iconic "MISSION PASSED! / RESPECT +" banner and the "THE BOSS WILL APPRECIATE THIS. • PHASE UP!" HUD toast as they advance from 1/4 Street Thug to 2/4 Made Associate.

![Mission Passed & Phase-Up HUD](docs/showcase/02-mission-passed-hud.png)

### Tactical Neon-Noir Map & GPS Route *(Location & Routing)*

Full-screen Leaflet map styled in Vice City neon-noir using free OpenStreetMap tiles (zero API keys), pulsing numbered mission blips, neon magenta GPS waypoint route line with live km/mi distance, and interactive Mission Briefing popups.

![Tactical Neon-Noir Map & GPS Route](docs/showcase/03-tactical-map.png)

### Crew Dossiers & 4-Phase Relationships *(Gamification & HUD)*

Painted GTA 6 character dossiers with category-specific 4-phase progression bars (Romantic: Running on Empty → Hot Together; Corporate: Street Thug → Kingpin), custom phase icons, and expandable 4-phase roadmaps.

![Crew Dossiers & 4-Phase Relationships](docs/showcase/04-crew-dossiers.png)

### GTA 6 Character & Avatar Studio *(Customization)*

Customize yourself or any crew member using 8 pre-generated GTA 6 painted key-art portraits, custom photo uploads with a GTA 6 Sunset Art Filter, 5 Leonida backdrops, and neon frame accents.

![GTA 6 Character & Avatar Studio](docs/showcase/05-avatar-studio.png)

### New Mission Contract & Mini-Map Picker *(Core Workspace)*

Quick-add modal (press Q anywhere) with interactive Wanted Star priority picker, "Who will appreciate this?" crew portraits, mission objectives checklist, and an embedded neon-noir map for pinning locations.

![New Mission Contract & Mini-Map Picker](docs/showcase/06-new-mission-modal.png)

### Recruit Crew & Relation Categories *(Gamification & HUD)*

Add real-life people (Partner, Manager, Crew, Family) and choose their Relation Category to preview their unique 4-phase progression ladder and pick a GTA 6 portrait.

![Recruit Crew & Relation Categories](docs/showcase/07-recruit-contact.png)

### Safehouse Settings & SQLite Engine *(Persistence & Audio)*

Durable local SQLite persistence (node:sqlite WAL mode) with live connection indicator, Web Audio 80s Vice-synth sound FX toggle, and one-click JSON export/import.

![Safehouse Settings & SQLite Engine](docs/showcase/08-safehouse-settings.png)

### Negative Karma & Transactional Undo *(Gamification & HUD)*

Abandoning an active mission linked to a contact triggers a crimson "X WILL REMEMBER THAT." negative karma toast (-6 Trust) with an instant transactional Undo (Ctrl+Z) button.

![Negative Karma & Transactional Undo](docs/showcase/09-negative-karma-hud.png)

### Heist Focus Timer HUD (+10 Speed Bonus) *(Core Workspace)*

Launch a 25-minute Focus Heist from any mission card — a sleek floating GTA countdown HUD tracks progress and awards a +10 REP Speed Bonus when you finish on time.

![Heist Focus Timer HUD (+10 Speed Bonus)](docs/showcase/10-heist-timer-hud.png)

### Leonida Stats, Streaks & MVP Bond *(Analytics & Streaks)*

Track consecutive daily mission streaks, 7-day neon Respect velocity, Heist Bonuses, your top MVP Crew bond, and an Operations breakdown.

![Leonida Stats, Streaks & MVP Bond](docs/showcase/11-leonida-stats.png)

### Dedicated Character Screen, 4-Phase Stance & Local AI *(Gamification & HUD)*

Every crew member has a dedicated Safehouse Screen with a cinematic Duo Stage that visually transforms across Phases 1–4, editable Local AI Personality Bio (SmolLM2 Web Worker), live speech bubble, and an optional Admin Override sandbox.

![Dedicated Character Screen, 4-Phase Stance & Local AI](docs/showcase/12-character-screen.png)

### Interactive Burner Chat & Mission Proposals *(Gamification & HUD)*

Multi-turn in-character Safehouse chat persisted in SQLite with New Session / Retry controls and interactive Mission Proposal cards you can Accept straight onto your task board.

![Interactive Burner Chat & Mission Proposals](docs/showcase/13-character-chat.png)

<!-- SHOWCASE:END -->

---

## Features

- **GTA 6 / Leonida Aesthetic** — Deep midnight noir surfaces, Leonida sunset gradients (hot magenta, sunset orange, palm gold), ocean neon cyan accents, condensed uppercase HUD typography, and a corner **GPS Radar** widget.
- **"X Will Appreciate This." Reputation System** — Assign tasks to starter contacts (*Future You*, *The Boss*, *Lucia*, *Jason*) or recruit your own contacts (*Partner*, *Boss*, *Crew*, *Family*). Completing missions triggers both a **`MISSION PASSED! / RESPECT +`** banner and a **`"<NAME> WILL APPRECIATE THIS."`** HUD toast that levels up their 4-phase relationship meter.
- **Interactive Real-World Tactical Map** — Powered by Leaflet + free OpenStreetMap tiles styled in dark neon-noir (no API key required):
  - Pulsing numbered mission blips color-coded by Operation.
  - Click any blip to open a **Mission Briefing** card and pass the mission directly from the map.
  - Toggleable neon magenta **GPS Route** line connecting active located missions with live total distance (`km` / `mi`).
  - Real-world address search (OpenStreetMap Nominatim) and **Drop Mission Blip** click-to-pin mode.
- **Todoist-Style Productivity** — *Today's Runs*, *Inbox*, *Upcoming*, custom color-coded *Operations* (projects), subtasks/objectives, **Wanted Star** priorities (1–4 stars), search, sorting, and `Q` quick-add shortcut.
- **Synthesized 80s Vice-Synth Audio FX** — Pure Web Audio API sound effects on mission completion, appreciation toasts, and menu blips (with a persistent mute toggle).
- **Durable SQLite Persistence & JSON Backup** — Automatically stores all tasks, operations, contacts, and reputation history in a local SQLite database (`data/vice-list.db`, WAL mode) using Node.js's built-in `node:sqlite`, plus one-click JSON export/import in **Safehouse Settings**.

---

## Prerequisites

- **Node.js** `v22.5+` (uses built-in `node:sqlite`, tested on `v24`)
- **npm** `v9+`

---

## Installation & Running Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/vincentbockaert/vice-list.git
   cd vice-list
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the app (SQLite API + Vite frontend)**
   ```bash
   npm run dev
   ```
   Open **http://localhost:5173** in your browser.
   Your SQLite database is created automatically at `data/vice-list.db` (ignored by Git).

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start both the SQLite API (`:3001`) and Vite frontend (`:5173`) |
| `npm run dev:server` | Start only the SQLite Express API with hot reload |
| `npm run dev:client` | Start only the Vite frontend |
| `npm run build` | Type-check (`tsc -b`) and build production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run Vitest unit tests (SQLite repository, reputation, and geo utilities) |
| `npm run showcase` | deterministically capture all UI states into `docs/showcase/` and refresh this README |
| `npm run showcase:install` | Install Playwright's Chromium binary (one-time setup for `npm run showcase`) |

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite 6**
- **Tailwind CSS v4**
- **SQLite (`node:sqlite`)** + **Express 5** REST API
- **Leaflet** (OpenStreetMap tiles + Nominatim geocoding, zero API keys needed)
- **Lucide React** icons
- **Web Audio API** (synthesized HUD audio)
- **Vitest** (unit tests)
