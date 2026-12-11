
import sqlite3

from config import DATABASE_PATH, HISTORY_LIMIT


def connect():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 5000")
    return conn


def initialize_database():

    with connect() as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS conversions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                amount REAL NOT NULL,
                base TEXT NOT NULL,
                target TEXT NOT NULL,
                rate REAL NOT NULL,
                result REAL NOT NULL,
                created_at TEXT DEFAULT
                    (datetime('now', 'localtime'))
            )
        """)

        conn.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_conversions_created
            ON conversions(created_at)
        """)


def save_conversion(data):

    with connect() as conn:

        conn.execute("""
            INSERT INTO conversions
            (amount, base, target, rate, result)
            VALUES (?, ?, ?, ?, ?)
        """, (
            data["amount"],
            data["base"],
            data["target"],
            data["rate"],
            data["result"]
        ))


def get_conversions(search="", limit=HISTORY_LIMIT):

    limit = max(1, min(int(limit), 500))

    with connect() as conn:

        if search:
            rows = conn.execute("""
                SELECT *
                FROM conversions
                WHERE base LIKE ?
                   OR target LIKE ?
                ORDER BY id DESC
                LIMIT ?
            """, (
                f"%{search}%",
                f"%{search}%",
                limit
            )).fetchall()

        else:
            rows = conn.execute("""
                SELECT *
                FROM conversions
                ORDER BY id DESC
                LIMIT ?
            """, (limit,)).fetchall()

        return [dict(row) for row in rows]


def get_conversion_count():

    with connect() as conn:

        result = conn.execute("""
            SELECT COUNT(*) AS total
            FROM conversions
        """).fetchone()

        return result["total"]


def clear_conversions():

    with connect() as conn:
        conn.execute("DELETE FROM conversions")
