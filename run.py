#!/usr/bin/env python3
"""Convenience script to run Knight-Watch locally."""

from app.main import create_app, Config

if __name__ == "__main__":
    app = create_app()
    cfg = Config()
    app.run(host="0.0.0.0", port=cfg.port, debug=False)
