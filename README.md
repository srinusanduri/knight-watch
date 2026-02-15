# ♞ Knight-Watch

A Python-based service that monitors a Lichess user's activity and provides automated parental/coaching oversight. Get email notifications with game summaries whenever a game is completed, and view recent games in a web dashboard.

## Features

- **Real-time Monitoring** – Polls Lichess for newly completed games at a configurable interval.
- **Email Notifications** – Sends rich HTML emails with game details: result, accuracy, blunders/mistakes/inaccuracies, time control, opponent rating, and opening.
- **Web Dashboard** – View the last N games in a clean table with all key stats and links to Lichess.
- **Modular Notification System** – Easily extend with new channels (SMS, WhatsApp, etc.) by implementing the `BaseNotifier` interface.
- **Docker Ready** – Run locally with Python or deploy as a Docker container.
- **Render.com Ready** – One-click deployment to Render using GitHub repository integration.

## Quick Start (Local Development)

### Prerequisites

- Python 3.12+
- A Gmail account with an [App Password](https://support.google.com/accounts/answer/185833) for SMTP

### 1. Clone & Install

```bash
git clone https://github.com/<your-username>/knight-watch.git
cd knight-watch
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure

Edit `config.yaml` with your settings:

```yaml
lichess:
  observed_account: moukthikasanduri    # Lichess username to monitor

notifications:
  email:
    enabled: true
    from_address: your_email@gmail.com
    to_addresses:
      - parent1@example.com
      - parent2@example.com
```

Create a `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
```

Then set your Gmail App Password in `.env`:

```
SMTP_PASSWORD=your_gmail_app_password_here
```

### 3. Run

```bash
python3 run.py
```

The service will:
- Start monitoring the configured Lichess account for new games.
- Send email notifications when a game is completed.
- Serve a web dashboard at [http://localhost:8585](http://localhost:8585).

## Web Dashboard

Visit `http://localhost:8585` to see a table of recent games. Use the dropdown to show 5, 10, 20, or 50 games.

| Column | Description |
|--------|-------------|
| Date | When the game was played |
| Result | Won / Lost / Draw |
| Opponent | Opponent's username |
| Opp Rating | Opponent's rating |
| Rating | Observed player's rating |
| Time | Time control (e.g. 10+0) |
| Opening | Opening name and ECO code |
| Moves | Total number of moves |
| ACPL | Average centipawn loss |
| Inacc. | Number of inaccuracies |
| Mistakes | Number of mistakes |
| Blunders | Number of blunders |

## Deployment on Render.com

### Prerequisites

- GitHub repository with this code (push to your fork or create a new repo)
- Gmail account with an App Password for SMTP

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial Knight-Watch setup"
git branch -M main
git remote add origin https://github.com/<your-username>/knight-watch.git
git push -u origin main
```

### Step 2: Create Render Service

1. Go to [render.com](https://render.com) and sign in with GitHub
2. Click **+ New** → **Web Service**
3. Select your `knight-watch` repository
4. Configure the service:
   - **Name**: `knight-watch` (or your preferred name)
   - **Environment**: `Docker`
   - **Region**: Choose closest to you
   - **Plan**: Free tier works fine for personal use

### Step 3: Add Environment Variables

In the Render dashboard for your service, click **Environment** and add:

```
SMTP_PASSWORD=your_gmail_app_password_here
```

If you need to override any config values, you can also set:

```
LICHESS_OBSERVED_ACCOUNT=moukthikasanduri
SMTP_FROM_ADDRESS=your_email@gmail.com
SMTP_TO_ADDRESSES=parent1@example.com,parent2@example.com
```

**Important:** Do NOT commit `.env` to GitHub. Render will use the environment variables you set in the dashboard.

### Step 4: Configure config.yaml

Update `config.yaml` in your repository with your actual configuration:

```yaml
lichess:
  observed_account: moukthikasanduri

notifications:
  email:
    enabled: true
    smtp_host: smtp.gmail.com
    smtp_port: 587
    use_tls: true
    from_address: your_email@gmail.com
    to_addresses:
      - parent1@example.com
      - parent2@example.com
```

### Step 5: Deploy

Click **Create Web Service**. Render will:
- Build the Docker image using the provided `Dockerfile`
- Deploy the application
- Assign you a public URL (e.g., `knight-watch-xxx.onrender.com`)

Your Knight-Watch service is now live! Visit the URL to see your dashboard.

### Auto-Redeploy on Push

Render automatically redeploys when you push to the `main` branch. Simply update your config or code and push:

```bash
git commit -am "Update config"
git push
```

### Render Deployment Notes

- **Port**: Render automatically sets the `PORT` environment variable. The app reads this and listens accordingly.
- **Dockerfile**: Uses Gunicorn as the production WSGI server (not Flask dev server).
- **Free Tier Limitations**: Free services go to sleep after 15 minutes of inactivity. Upgrade to a paid plan if you want continuous monitoring.
- **Logs**: View logs in the Render dashboard under **Logs**.
- **Custom Domain**: Under **Settings**, you can add a custom domain (e.g., `knight-watch.yourdomain.com`).

## Docker (Local)

### Build

```bash
docker build -t knight-watch .
```

### Run

```bash
docker run -d \
  --name knight-watch \
  -p 8585:8585 \
  -v $(pwd)/config.yaml:/app/config.yaml:ro \
  --env-file .env \
  knight-watch
```

## Project Structure

```
knight-watch/
├── app/
│   ├── __init__.py
│   ├── config.py              # YAML + .env config loader
│   ├── lichess_client.py      # Lichess API client
│   ├── game_analysis.py       # Game summary & formatting
│   ├── monitor.py             # Background game polling
│   ├── main.py                # Flask app factory & entry point
│   ├── routes.py              # Web dashboard routes
│   ├── notifiers/
│   │   ├── __init__.py
│   │   ├── base.py            # Abstract notifier interface
│   │   ├── dispatcher.py      # Fan-out to all notifiers
│   │   └── email_notifier.py  # Gmail SMTP notifier
│   └── templates/
│       └── index.html         # Dashboard template
├── config.yaml                # Application configuration
├── .env.example               # Environment variable template
├── .gitignore
├── Dockerfile
├── Procfile                   # Render deployment config
├── requirements.txt
├── run.py                     # Dev entry point
└── README.md
```

## Adding a New Notification Channel

1. Create a new file in `app/notifiers/` (e.g. `sms_notifier.py`).
2. Implement the `BaseNotifier` interface:

```python
from .base import BaseNotifier

class SmsNotifier(BaseNotifier):
    def __init__(self, config):
        self.config = config

    def is_enabled(self) -> bool:
        return True  # check config

    def notify(self, subject, plain_body, html_body=None):
        # send SMS
        pass
```

3. Register it in `app/main.py`:

```python
from .notifiers.sms_notifier import SmsNotifier
dispatcher.register(SmsNotifier(cfg))
```

## License

MIT
