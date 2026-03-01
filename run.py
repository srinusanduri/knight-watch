#!/usr/bin/env python3
"""Convenience script to run Knight-Watch locally.

Builds the React frontend, then starts the Flask server — single process.
"""

import os
import subprocess
import sys

FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "frontend")


def build_frontend():
    """Run the Vite production build so Flask can serve the SPA."""
    if not os.path.isdir(FRONTEND_DIR):
        print("[knight-watch] frontend/ directory not found, skipping build")
        return

    # Check if node_modules exist, install if not
    if not os.path.isdir(os.path.join(FRONTEND_DIR, "node_modules")):
        print("[knight-watch] Installing frontend dependencies...")
        subprocess.run(["npm", "install"], cwd=FRONTEND_DIR, check=True)

    print("[knight-watch] Building frontend...")
    subprocess.run(["npm", "run", "build"], cwd=FRONTEND_DIR, check=True)
    print("[knight-watch] Frontend build complete")


if __name__ == "__main__":
    build_frontend()

    from app.main import create_app, Config
    app = create_app()
    cfg = Config()
    app.run(host="0.0.0.0", port=cfg.port, debug=False)
