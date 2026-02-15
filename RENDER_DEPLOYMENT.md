# Render.com Deployment Quick Reference

## Prerequisites
- GitHub account with `knight-watch` repo pushed
- Gmail account with App Password for SMTP

## Deployment Steps

### 1. Push Code to GitHub
```bash
git init
git add .
git commit -m "Initial Knight-Watch setup"
git branch -M main
git remote add origin https://github.com/<your-username>/knight-watch.git
git push -u origin main
```

### 2. Go to Render.com
1. Sign in at [render.com](https://render.com) with GitHub
2. Click **+ New** → **Web Service**
3. Select `knight-watch` repository

### 3. Configure Service
| Field | Value |
|-------|-------|
| **Name** | `knight-watch` |
| **Environment** | `Docker` |
| **Region** | Your nearest region |
| **Plan** | Free (or paid for continuous monitoring) |

### 4. Set Environment Variables
Add these in the **Environment** section of Render dashboard:

```
SMTP_PASSWORD=your_gmail_app_password_here
```

Optional overrides:
```
LICHESS_OBSERVED_ACCOUNT=moukthikasanduri
SMTP_FROM_ADDRESS=your_email@gmail.com
SMTP_TO_ADDRESSES=parent1@example.com,parent2@example.com
```

### 5. Update config.yaml
Before deploying, update `config.yaml` in your repo with:
- Lichess account to monitor
- Email addresses to notify
- SMTP settings (from address, etc.)

### 6. Deploy
Click **Create Web Service**. Render will:
- Build Docker image
- Deploy to production
- Assign public URL (e.g., `knight-watch-xxx.onrender.com`)

## After Deployment

### View Logs
- Render Dashboard → Your Service → **Logs**

### Update Configuration
1. Edit `config.yaml` or `.env` variables in Render dashboard
2. Push to `main` branch (auto-redeploy)
3. Or manually trigger redeploy in dashboard

### Custom Domain
- Service Settings → **Custom Domains**
- Add your domain (e.g., `knight-watch.yourdomain.com`)

### Troubleshooting

**"Port already in use"**
- This won't happen on Render; it manages ports automatically

**"SMTP_PASSWORD not set"**
- Check Render **Environment** variables
- Must match `.env` variable name exactly

**"Service sleeping"** (Free tier)
- Free services sleep after 15 min of inactivity
- Upgrade to Starter ($12/month) for continuous uptime

**"Games not updating"**
- Check **Logs** for errors
- Verify `observed_account` in `config.yaml`
- Monitor thread runs every 60 seconds by default

## Key Files for Render

| File | Purpose |
|------|---------|
| `Dockerfile` | Docker image build configuration |
| `Procfile` | Specifies `gunicorn` web process |
| `config.yaml` | Application configuration (commit to repo) |
| `.env.example` | Template for secrets (do NOT commit `.env`) |
| `requirements.txt` | Python dependencies |

## Security Notes

- ✅ Do NOT commit `.env` file to GitHub
- ✅ Use Render's **Environment** dashboard for secrets
- ✅ Email password stored securely in Render
- ✅ `config.yaml` can be committed (contains no secrets)
