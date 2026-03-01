"""SQLite database module for persistent storage."""

import sqlite3
import uuid
from datetime import datetime, timezone


class Database:
    """Thin wrapper around SQLite for questions/notes storage."""

    def __init__(self, db_path: str):
        self._conn = sqlite3.connect(db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._create_tables()

    def _create_tables(self):
        self._conn.executescript("""
            CREATE TABLE IF NOT EXISTS questions (
                id TEXT PRIMARY KEY,
                game_id TEXT NOT NULL,
                text TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_questions_game_id ON questions(game_id);

            CREATE TABLE IF NOT EXISTS review_flags (
                game_id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL
            );
        """)

    def add_question(self, game_id: str, text: str) -> dict:
        question = {
            "id": str(uuid.uuid4()),
            "game_id": game_id,
            "text": text,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._conn.execute(
            "INSERT INTO questions (id, game_id, text, created_at) VALUES (?, ?, ?, ?)",
            (question["id"], question["game_id"], question["text"], question["created_at"]),
        )
        self._conn.commit()
        return question

    def get_questions(self, game_id: str | None = None) -> list[dict]:
        if game_id:
            rows = self._conn.execute(
                "SELECT id, game_id, text, created_at FROM questions WHERE game_id = ? ORDER BY created_at DESC",
                (game_id,),
            ).fetchall()
        else:
            rows = self._conn.execute(
                "SELECT id, game_id, text, created_at FROM questions ORDER BY created_at DESC"
            ).fetchall()
        return [dict(row) for row in rows]

    def delete_question(self, question_id: str) -> bool:
        cursor = self._conn.execute("DELETE FROM questions WHERE id = ?", (question_id,))
        self._conn.commit()
        return cursor.rowcount > 0

    def set_review_flag(self, game_id: str) -> None:
        self._conn.execute(
            "INSERT OR IGNORE INTO review_flags (game_id, created_at) VALUES (?, ?)",
            (game_id, datetime.now(timezone.utc).isoformat()),
        )
        self._conn.commit()

    def remove_review_flag(self, game_id: str) -> None:
        self._conn.execute("DELETE FROM review_flags WHERE game_id = ?", (game_id,))
        self._conn.commit()

    def get_review_flags(self) -> set[str]:
        rows = self._conn.execute("SELECT game_id FROM review_flags").fetchall()
        return {row["game_id"] for row in rows}

    def is_review_flagged(self, game_id: str) -> bool:
        row = self._conn.execute(
            "SELECT 1 FROM review_flags WHERE game_id = ?", (game_id,)
        ).fetchone()
        return row is not None
