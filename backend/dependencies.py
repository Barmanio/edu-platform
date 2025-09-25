from fastapi import Request
from .api.auth import SESSIONS
from .database import get_db_connection


def get_current_user(request: Request = None):
    if not request:
        return None
    session_id = request.cookies.get("session_id")
    if not session_id or session_id not in SESSIONS:
        return None
    username = SESSIONS[session_id]

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT username, is_admin FROM users WHERE username = %s", (username,)
        )
        user = cursor.fetchone()
        return dict(user) if user else None
    except Exception as e:
        print(f"Ошибка получения пользователя: {e}")
        return None
    finally:
        conn.close()
