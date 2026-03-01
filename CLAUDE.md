# Knight Watch - Project Context

## What This Project Is

A Python-based service that monitors a Lichess user's chess activity and provides automated parental/coaching oversight. It polls the Lichess API for completed games, sends email notifications with game summaries, and provides a web dashboard for reviewing performance.

## Architecture

Monolithic service with a React frontend and Flask backend. The backend exposes a REST API and the frontend is a single-page application built with Vite + React.

### Backend (Flask)

- **Framework:** Flask 3.x, served by Gunicorn in production
- **Entry point:** `run.py` (dev), `Procfile` (production on Render.com)
- **App factory:** `app/main.py`
- **Configuration:** `config.yaml` + `.env` (env vars take priority)
- **Key modules:**
  - `app/routes.py` — API endpoints
  - `app/lichess_client.py` — Lichess API client
  - `app/game_analysis.py` — Game summary and analysis logic
  - `app/monitor.py` — Background polling thread for new games
  - `app/notifiers/` — Notification system (email, extensible)

### Frontend (React + Vite)

- **Location:** `frontend/`
- **Stack:** React, Vite, React Router, TypeScript
- **Key pages:**
  - Home — Dashboard table of recent games
  - Game Detail — Detailed view of a single game with stats, moves, questions/notes
- **Styling:** Tailwind CSS (dark theme)
- **Build:** Vite outputs static assets to `app/static/dist/`; Flask serves them at runtime

### Data Flow

```
Lichess API → GameMonitor (background thread) → NotificationDispatcher → Email
                                               ↓
                                         Flask REST API ← React Frontend
```

## Key Features

1. **Game Monitoring** — Background thread polls Lichess every 60s (configurable) for new completed games
2. **Email Notifications** — Rich HTML game summaries via Gmail SMTP
3. **Web Dashboard** — Table of recent games with stats (result, time control, rating, blunders, opening, etc.)
4. **Game Detail View** — Deep dive into individual game analysis
5. **Questions/Notes** — Students can log questions about specific games for their trainer to review later
6. **Trainer View** — Trainers can review games and associated student questions

## User Roles

- **Student** — Views their game dashboard, adds questions/notes about games for their trainer
- **Trainer** — Reviews the student's games and responds to logged questions

## API Endpoints

- `GET /` — Serves the React SPA (catch-all for client-side routing)
- `GET /api/games` — List recent games (query param: `?n=<count>`)
- `GET /api/game/<game_id>` — Individual game summary as JSON
- `GET /api/questions?game_id=<id>` — List questions (optionally filtered by game)
- `POST /api/questions` — Add a question (body: `{game_id, text}`)
- `DELETE /api/questions/<id>` — Delete a question

## Development

Single command — builds the frontend and starts the Flask server:
```bash
python3 run.py
```
This automatically runs `npm install` + `npm run build` in `frontend/`, then starts Flask on port 8585. One process, one service.

## Deployment

- **Docker:** `Dockerfile` for containerized deployment
- **Render.com:** Auto-deploy from GitHub via `Procfile`
- Python 3.12+

## Configuration

- `config.yaml` — App settings (port, poll interval, Lichess account, default game count)
- `.env` — Secrets (email credentials, API tokens)
- See `.env.example` for required environment variables

## Database

- **Engine:** SQLite (stdlib `sqlite3`, no external dependencies)
- **Default path:** `data/knight_watch.db` (configurable via `database.path` in `config.yaml` or `DB_PATH` env var)
- **Module:** `app/database.py` — `Database` class with CRUD methods for questions/notes
- **Schema:** `questions` table (`id TEXT PK, game_id TEXT, text TEXT, created_at TEXT`), indexed on `game_id`
- Game data is still fetched live from the Lichess API on each request
