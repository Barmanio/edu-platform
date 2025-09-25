import re
import subprocess
import tempfile
import os
from passlib.context import CryptContext
from backend.database import get_db_connection  # Абсолютный импорт


def run_code_safely(code, input_data):
    """
    Безопасно запускает Python код с переданными входными данными.
    Корректно обрабатывает русскую кодировку.
    """
    try:
        # Создаем временный файл с UTF-8 кодировкой
        with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False, encoding='utf-8') as f:
            # Добавляем декларацию кодировки
            if not any(line.startswith(('# coding', '# -*- coding')) for line in code.split('\n')[:2]):
                f.write('# -*- coding: utf-8 -*-\n')
            f.write(code)
            temp_file = f.name

        try:
            # Запускаем процесс с явным указанием кодировки
            env = os.environ.copy()
            env['PYTHONIOENCODING'] = 'utf-8'

            process = subprocess.Popen(
                ['python', temp_file],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                env=env,
                text=True,
                encoding='utf-8'
            )

            # Передаем входные данные
            stdout, stderr = process.communicate(input=input_data)

            if process.returncode != 0:
                return f"Ошибка выполнения: {stderr}"

            return stdout

        finally:
            try:
                os.unlink(temp_file)
            except:
                pass

    except Exception as e:
        return f"Ошибка: {str(e)}"


def init_db():
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Создаем таблицу пользователей
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password TEXT NOT NULL,
                is_admin BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Создаем остальные таблицы (независимо от существования admin)

        # Основные таблицы
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS tasks (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS test_cases (
                id SERIAL PRIMARY KEY,
                task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
                input TEXT NOT NULL,
                expected TEXT NOT NULL
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS attempts (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) NOT NULL,
                task_id INTEGER NOT NULL REFERENCES tasks(id),
                code TEXT,
                passed INTEGER NOT NULL,
                total_tests INTEGER NOT NULL,
                submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_tasks (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) NOT NULL,
                task_id INTEGER NOT NULL REFERENCES tasks(id),
                code TEXT,
                status VARCHAR(20) NOT NULL DEFAULT 'pending',
                submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(username, task_id)
            )
        """)

        # Курсы
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS courses (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS topics (
                id SERIAL PRIMARY KEY,
                course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
                title VARCHAR(255) NOT NULL,
                position INTEGER DEFAULT 0
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS lessons (
                id SERIAL PRIMARY KEY,
                topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
                title VARCHAR(255) NOT NULL,
                position INTEGER DEFAULT 0
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS lesson_pages (
                id SERIAL PRIMARY KEY,
                lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
                page_type VARCHAR(20) NOT NULL CHECK(page_type IN ('theory', 'practice', 'task', 'test')),
                title VARCHAR(255),
                content TEXT,
                task_id INTEGER REFERENCES tasks(id),
                position INTEGER DEFAULT 0
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_progress (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) NOT NULL,
                page_id INTEGER NOT NULL REFERENCES lesson_pages(id),
                completed_at TIMESTAMP,
                UNIQUE(username, page_id)
            )
        """)

        # Таблицы для тестов
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS quizzes (
                id SERIAL PRIMARY KEY,
                lesson_page_id INTEGER NOT NULL REFERENCES lesson_pages(id) ON DELETE CASCADE,
                question TEXT NOT NULL,
                question_type VARCHAR(20) NOT NULL CHECK(question_type IN ('single', 'multiple', 'text'))
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS quiz_options (
                id SERIAL PRIMARY KEY,
                quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
                option_text TEXT NOT NULL,
                is_correct BOOLEAN DEFAULT FALSE
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS quiz_answers (
                id SERIAL PRIMARY KEY,
                quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
                correct_answer TEXT
            )
        """)


        # Добавляем таблицу для результатов тестов
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_quiz_results (
                id SERIAL PRIMARY KEY,
                username VARCHAR(100) NOT NULL,
                page_id INTEGER NOT NULL,
                correct_count INTEGER NOT NULL,
                total_count INTEGER NOT NULL,
                passed BOOLEAN NOT NULL,
                submitted_at TIMESTAMP DEFAULT NOW(),
                UNIQUE(username, page_id)
            )
        """)

        # Создаем администратора, если его нет
        cursor.execute("SELECT * FROM users WHERE username = %s", ("admin",))
        if not cursor.fetchone():
            hashed = pwd_context.hash("admin")
            cursor.execute(
                "INSERT INTO users (username, password, is_admin) VALUES (%s, %s, %s)",
                ("admin", hashed, True)
            )

        conn.commit()
        print("База данных успешно инициализирована")

    except Exception as e:
        print(f"Ошибка инициализации БД: {e}")
        conn.rollback()
        raise
    finally:
        conn.close()