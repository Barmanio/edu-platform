from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from passlib.context import CryptContext
from dotenv import load_dotenv
import os

# Загрузка переменных окружения
load_dotenv()

# Инициализация приложения
app = FastAPI()

# === CORS ===
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# === Инициализация БД при старте ===
@app.on_event("startup")
async def startup_event():
    from .utils import init_db
    init_db()

# === Подключение роутеров ===
from backend.api import tasks, auth, courses, profile, admin, quiz

app.include_router(tasks.router)
app.include_router(auth.router)
app.include_router(courses.router)
app.include_router(profile.router)
app.include_router(admin.router)
app.include_router(quiz.router)

# Корневой маршрут (опционально)
@app.get("/")
async def root():
    return {"message": "Edu Platform API"}
