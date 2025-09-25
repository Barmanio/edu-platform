from fastapi import APIRouter, Form, Request
from fastapi.responses import JSONResponse
from backend.database import get_db_connection
from passlib.context import CryptContext
import secrets

SESSIONS = {}

router = APIRouter()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

@router.post("/api/login")
async def login(username: str = Form(...), password: str = Form(...)):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT username, password, is_admin FROM users WHERE username = %s", (username,)
        )
        user = cursor.fetchone()

        if not user or not pwd_context.verify(password, user["password"]):
            return JSONResponse({"error": "Неверный логин или пароль"}, status_code=401)

        # Создаём сессию
        session_id = secrets.token_urlsafe(32)
        SESSIONS[session_id] = username

        response = JSONResponse({
            "success": "Вход выполнен",
            "username": user["username"],
            "is_admin": bool(user["is_admin"])
        })
        response.set_cookie(
            key="session_id",
            value=session_id,
            httponly=True,
            secure=False,
            samesite="Lax",
            max_age=3600
        )
        return response
    except Exception as e:
        print(f"Ошибка входа: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


# 📌 Регистрация
@router.post("/api/register")
async def register(username: str = Form(...), password: str = Form(...)):
    if len(username) < 3:
        return JSONResponse({"error": "Логин должен быть не менее 3 символов"}, status_code=400)
    if len(password) < 5:
        return JSONResponse({"error": "Пароль должен быть не менее 5 символов"}, status_code=400)

    hashed = pwd_context.hash(password)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO users (username, password, is_admin) VALUES (%s, %s, %s)",
            (username, hashed, False)
        )
        conn.commit()
        return JSONResponse({"success": "Регистрация прошла успешно"})
    except psycopg2.IntegrityError:
        return JSONResponse({"error": "Пользователь с таким именем уже существует"}, status_code=400)
    except Exception as e:
        return JSONResponse({"error": f"Ошибка сервера: {str(e)}"}, status_code=500)
    finally:
        conn.close()


# 📌 Выход
@router.post("/api/logout")
async def logout(request: Request):
    session_id = request.cookies.get("session_id")
    if session_id and session_id in SESSIONS:
        del SESSIONS[session_id]
    response = JSONResponse({"success": "Выход выполнен"})
    response.delete_cookie("session_id")
    return response