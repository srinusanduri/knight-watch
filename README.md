# Knight-Watch

A Python-based service that monitors a Lichess user's activity and provides automated parental/coaching oversight. View recent games in a rich web dashboard, drill into individual game details, log questions for your trainer, and get email notifications whenever a game is completed.

## Features

- **Games Dashboard** -- Rich table of recent games with result, accuracy, blunders/mistakes, time control, opponent rating, opening, and more. Click any game to view full details.
- **Game Detail View** -- Deep dive into a single game with stat cards, game info, and questions/notes section.
- **Questions & Notes** -- Students can log questions about specific games (from the dashboard or game detail page) for their trainer to review later.
- **Real-time Monitoring** -- Background thread polls Lichess for newly completed games at a configurable interval.
- **Email Notifications** -- Sends rich HTML emails with game summaries on game completion.
- **Modular Notification System** -- Extend with new channels (SMS, WhatsApp, etc.) by implementing the `BaseNotifier` interface.

## Architecture

Single monolithic service -- Flask serves both the REST API and the React frontend. One process, one deployment.

```
frontend/ (React + Vite + TypeScript)
    │  npm run build
    ▼
app/static/dist/          ← built SPA assets
app/routes.py             ← /api/* endpoints + SPA catch-all
app/main.py               ← Flask app factory
app/lichess_client.py     ← Lichess API client
app/game_analysis.py      ← Game summary logic
app/monitor.py            ← Background game polling
app/notifiers/            ← Email (and future) notifiers
```

## Prerequisites

- **Python 3.12+**
- **Node.js 18+** and npm (for building the frontend)
- A Gmail account with an [App Password](https://support.google.com/accounts/answer/185833) for email notifications

## Local Development

### 1. Clone & install Python dependencies

```bash
git clone https://github.com/<your-username>/knight-watch.git
cd knight-watch
python3 -m venv .venv
source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure

Edit `config.yaml` with your settings:

```yaml
lichess:
  observed_account: your_lichess_username

notifications:
  email:
    enabled: true
    from_address: your_email@gmail.com
    to_addresses:
      - parent@example.com
```

Optionally configure the SQLite database path (defaults to `data/knight_watch.db`):

```yaml
database:
  path: data/knight_watch.db
```

Create a `.env` file from the template and set your Gmail App Password:

```bash
cp .env.example .env
# Edit .env and set SMTP_PASSWORD=your_gmail_app_password_here
```

### 3. Run

```bash
python3 run.py
```

This single command will:
1. Install frontend npm dependencies (if `node_modules/` is missing)
2. Build the React app via Vite (output: `app/static/dist/`)
3. Start the Flask server on [http://localhost:8585](http://localhost:8585)

The dashboard, game detail pages, and all API endpoints are served from this one process.

### Rebuilding the frontend manually

If you make changes to files in `frontend/src/`, you can rebuild without restarting the server:

```bash
cd frontend
npm run build
```

Then refresh your browser. Or simply restart with `python3 run.py` which rebuilds automatically.

## Docker

### Build

```bash
docker build -t knight-watch .
```

The Docker build installs Node.js, builds the frontend, and packages everything into a single image.

### Run

```bash
docker run -d \
  --name knight-watch \
  -p 8585:8585 \
  -v $(pwd)/config.yaml:/app/config.yaml:ro \
  --env-file .env \
  knight-watch
```

Visit [http://localhost:8585](http://localhost:8585).

## Deployment on Render.com

### 1. Push to GitHub

```bash
git add .
git commit -m "Deploy knight-watch"
git push -u origin main
```

### 2. Create Render Web Service

1. Go to [render.com](https://render.com) and sign in with GitHub
2. Click **+ New** > **Web Service**
3. Select your `knight-watch` repository
4. Configure:
   - **Environment**: Docker
   - **Plan**: Free tier works for personal use

### 3. Set environment variables

In the Render dashboard under **Environment**, add:

```
SMTP_PASSWORD=your_gmail_app_password_here
```

### 4. Deploy

Click **Create Web Service**. Render will build the Docker image (including the frontend build), deploy it, and assign a public URL.

### Notes

- **Auto-redeploy**: Render redeploys on every push to `main`.
- **Port**: Render sets the `PORT` env var automatically; the app reads it.
- **Free tier**: Services sleep after 15 min of inactivity. Upgrade for continuous monitoring.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/games?n=10` | List recent game summaries |
| `GET` | `/api/game/<game_id>` | Single game summary |
| `GET` | `/api/questions?game_id=<id>` | List questions (optionally filtered by game) |
| `POST` | `/api/questions` | Add a question (`{game_id, text}`) |
| `DELETE` | `/api/questions/<id>` | Delete a question |
| `GET` | `/*` | Serves the React SPA |

## Project Structure

```
knight-watch/
├── data/                          # SQLite database (git-ignored)
├── app/
│   ├── __init__.py
│   ├── config.py                # YAML + .env config loader
│   ├── database.py              # SQLite database (questions/notes)
│   ├── lichess_client.py        # Lichess API client
│   ├── game_analysis.py         # Game summary & formatting
│   ├── monitor.py               # Background game polling
│   ├── main.py                  # Flask app factory
│   ├── routes.py                # REST API + SPA serving
│   ├── static/dist/             # Built frontend assets (git-ignored)
│   └── notifiers/
│       ├── base.py              # Abstract notifier interface
│       ├── dispatcher.py        # Fan-out to all notifiers
│       └── email_notifier.py    # Gmail SMTP notifier
├── frontend/
│   ├── src/
│   │   ├── api.ts               # API client functions
│   │   ├── types.ts             # TypeScript interfaces
│   │   ├── App.tsx              # Router setup
│   │   ├── pages/
│   │   │   ├── Home.tsx         # Games dashboard
│   │   │   └── GameDetail.tsx   # Single game view
│   │   └── components/
│   │       ├── Layout.tsx       # Shared header/nav
│   │       ├── QuickQuestion.tsx # Question input form
│   │       └── QuestionList.tsx  # Question display list
│   ├── package.json
│   └── vite.config.ts
├── config.yaml
├── .env.example
├── Dockerfile
├── Procfile
├── requirements.txt
├── run.py                       # Single entry point (build + serve)
└── README.md
```

## Adding a New Notification Channel

1. Create a new file in `app/notifiers/` (e.g., `sms_notifier.py`).
2. Implement the `BaseNotifier` interface:

```python
from .base import BaseNotifier

class SmsNotifier(BaseNotifier):
    def __init__(self, config):
        self.config = config

    def is_enabled(self) -> bool:
        return True

    def notify(self, subject, plain_body, html_body=None):
        # send SMS
        pass
```

3. Register it in `app/main.py`:

```python
from .notifiers.sms_notifier import SmsNotifier
dispatcher.register(SmsNotifier(cfg))
```
