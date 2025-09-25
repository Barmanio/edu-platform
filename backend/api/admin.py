from fastapi import APIRouter, Form, Request
from fastapi.responses import JSONResponse
from datetime import datetime, timedelta
from backend.api.auth import SESSIONS
from backend.database import get_db_connection
from backend.dependencies import get_current_user

router = APIRouter(prefix="/api/admin")


@router.get("/stats")
async def admin_stats(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Общее количество пользователей
        cursor.execute("SELECT COUNT(*) as count FROM users")
        total_users = cursor.fetchone()["count"]

        # Количество администраторов
        cursor.execute("SELECT COUNT(*) as count FROM users WHERE is_admin = TRUE")
        admin_users = cursor.fetchone()["count"]

        # Количество обычных пользователей
        regular_users = total_users - admin_users

        # Количество курсов
        cursor.execute("SELECT COUNT(*) as count FROM courses")
        total_courses = cursor.fetchone()["count"]

        # Количество тем
        cursor.execute("SELECT COUNT(*) as count FROM topics")
        total_topics = cursor.fetchone()["count"]

        # Количество уроков
        cursor.execute("SELECT COUNT(*) as count FROM lessons")
        total_lessons = cursor.fetchone()["count"]

        # Количество страниц уроков
        cursor.execute("SELECT COUNT(*) as count FROM lesson_pages")
        total_pages = cursor.fetchone()["count"]

        # Количество задач
        cursor.execute("SELECT COUNT(*) as count FROM tasks")
        total_tasks = cursor.fetchone()["count"]

        # Количество выполненных задач (уникальные пользователи, решившие задачи)
        cursor.execute("""
            SELECT COUNT(DISTINCT username) as count 
            FROM attempts 
            WHERE passed = total_tests
        """)
        completed_tasks = cursor.fetchone()["count"]

        # Количество тестовых вопросов
        cursor.execute("SELECT COUNT(*) as count FROM quizzes")
        total_quizzes = cursor.fetchone()["count"]

        # Активность пользователей (пользователи с прогрессом)
        cursor.execute("""
            SELECT COUNT(DISTINCT username) as count 
            FROM user_progress 
            WHERE completed_at IS NOT NULL
        """)
        active_users = cursor.fetchone()["count"]

        # Процент завершения задач
        completion_rate = (completed_tasks / total_users * 100) if total_users > 0 else 0

        # Статистика по пользователям - ИСПРАВЛЕННЫЙ ЗАПРОС
        cursor.execute("""
            SELECT 
                u.username,
                u.created_at as registration_date,
                (SELECT COUNT(DISTINCT page_id) FROM user_progress WHERE username = u.username AND completed_at IS NOT NULL) as completed_pages,
                (SELECT COUNT(*) FROM attempts WHERE username = u.username) as total_attempts,
                (SELECT COUNT(DISTINCT task_id) FROM attempts WHERE username = u.username AND passed = total_tests) as successful_tasks,
                (SELECT COUNT(DISTINCT page_id) FROM user_quiz_results WHERE username = u.username AND passed = TRUE) as passed_quizzes
            FROM users u
            ORDER BY u.created_at DESC
        """)
        users_stats = cursor.fetchall()

        # Преобразуем даты в строки
        users_stats = [
            {
                "id": f"user_{i+1}",
                "username": user["username"],
                "registration_date": user["registration_date"].isoformat() if user["registration_date"] else None,
                "completed_pages": user["completed_pages"] or 0,
                "total_attempts": user["total_attempts"] or 0,
                "successful_tasks": user["successful_tasks"] or 0,
                "passed_quizzes": user["passed_quizzes"] or 0,
                "progress_percentage": round((user["completed_pages"] / total_pages * 100), 1) if total_pages > 0 else 0
            }
            for i, user in enumerate(users_stats)
        ]

        # Статистика по курсам
        cursor.execute("""
            SELECT 
                c.id,
                c.title,
                COUNT(DISTINCT t.id) as topics_count,
                COUNT(DISTINCT l.id) as lessons_count,
                COUNT(DISTINCT lp.id) as pages_count,
                COUNT(DISTINCT up.username) as active_users
            FROM courses c
            LEFT JOIN topics t ON c.id = t.course_id
            LEFT JOIN lessons l ON t.id = l.topic_id
            LEFT JOIN lesson_pages lp ON l.id = lp.lesson_id
            LEFT JOIN user_progress up ON lp.id = up.page_id AND up.completed_at IS NOT NULL
            GROUP BY c.id, c.title
            ORDER BY c.title
        """)
        courses_stats = cursor.fetchall()

        courses_stats = [
            {
                "id": course["id"],
                "title": course["title"],
                "topics_count": course["topics_count"] or 0,
                "lessons_count": course["lessons_count"] or 0,
                "pages_count": course["pages_count"] or 0,
                "active_users": course["active_users"] or 0,
                "completion_rate": round((course["active_users"] / total_users * 100), 1) if total_users > 0 else 0
            }
            for course in courses_stats
        ]

        # Новые пользователи за последние 7 дней
        seven_days_ago = (datetime.now() - timedelta(days=7)).isoformat()
        cursor.execute("""
            SELECT id, username, created_at 
            FROM users 
            WHERE created_at >= %s 
            ORDER BY created_at DESC 
            LIMIT 10
        """, (seven_days_ago,))
        recent_registrations = cursor.fetchall() or []

        recent_registrations = [
            {
                "id": r["id"],
                "username": r["username"],
                "created_at": r["created_at"].isoformat() if r["created_at"] else None,
                "days_ago": (datetime.now() - r["created_at"]).days if r["created_at"] else None
            }
            for r in recent_registrations
        ]

        return {
            "summary": {
                "total_users": total_users,
                "admin_users": admin_users,
                "regular_users": regular_users,
                "total_courses": total_courses,
                "total_topics": total_topics,
                "total_lessons": total_lessons,
                "total_pages": total_pages,
                "total_tasks": total_tasks,
                "completed_tasks": completed_tasks,
                "total_quizzes": total_quizzes,
                "active_users": active_users,
                "completion_rate": round(completion_rate, 1),
                "avg_progress": round(sum(user["progress_percentage"] for user in users_stats) / len(users_stats), 1) if users_stats else 0
            },
            "users_stats": users_stats,
            "courses_stats": courses_stats,
            "recent_registrations": recent_registrations,
            "last_updated": datetime.now().isoformat()
        }

    except Exception as e:
        print("Ошибка при сборе статистики:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.post("/delete-quiz")
async def delete_quiz(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    data = await request.json()
    quiz_id = data.get("quiz_id")
    if not quiz_id:
        return JSONResponse({"error": "Не указан ID вопроса"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM quizzes WHERE id = %s", (quiz_id,))
        conn.commit()
        return JSONResponse({"success": "Вопрос удален"})
    except Exception as e:
        print("Ошибка при удалении вопроса:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


@router.post("/delete-task")
async def delete_task(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    data = await request.json()
    task_id = data.get("task_id")
    if not task_id:
        return JSONResponse({"error": "Не указан ID задачи"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Сначала проверяем, используется ли задача в каких-либо страницах уроков
        cursor.execute("SELECT id FROM lesson_pages WHERE task_id = %s", (task_id,))
        if cursor.fetchone():
            return JSONResponse({
                "error": "Невозможно удалить задачу: она используется в уроках. Сначала удалите связь с уроками."
            }, status_code=400)

        # Удаляем все связанные записи в правильном порядке
        # 1. Удаляем попытки решения (attempts)
        cursor.execute("DELETE FROM attempts WHERE task_id = %s", (task_id,))

        # 2. Удаляем записи о выполнении задач пользователями (user_tasks)
        cursor.execute("DELETE FROM user_tasks WHERE task_id = %s", (task_id,))

        # 3. Удаляем тестовые случаи (test_cases)
        cursor.execute("DELETE FROM test_cases WHERE task_id = %s", (task_id,))

        # 4. Удаляем саму задачу (tasks)
        cursor.execute("DELETE FROM tasks WHERE id = %s", (task_id,))

        conn.commit()

        return JSONResponse({"success": "Задача удалена"})
    except Exception as e:
        print(f"Ошибка удаления задачи: {e}")
        conn.rollback()
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()



# 📚 Курсы: GET /api/admin/courses — список
@router.get("/courses")
async def admin_get_courses(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM courses ORDER BY created_at DESC")
        courses = cursor.fetchall()
        return {"courses": courses}
    finally:
        conn.close()


# 📝 Курсы: POST /api/admin/courses — создать
@router.post("/courses")
async def admin_create_course(
    request: Request,
    title: str = Form(...),
    description: str = Form(...)
):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    if len(title) < 2:
        return JSONResponse({"error": "Название слишком короткое"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO courses (title, description) VALUES (%s, %s) RETURNING id",
            (title, description)
        )
        course_id = cursor.fetchone()["id"]
        conn.commit()
        return {"success": True, "id": course_id}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
    finally:
        conn.close()


# ✏️ Курсы: PUT /api/admin/courses/{id} — редактировать
@router.put("/courses/{course_id}")
async def admin_update_course(
    course_id: int,
    request: Request,
    title: str = Form(None),
    description: str = Form(None)
):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE courses SET title = COALESCE(%s, title), description = COALESCE(%s, description) WHERE id = %s",
            (title, description, course_id)
        )
        conn.commit()
        if cursor.rowcount == 0:
            return JSONResponse({"error": "Курс не найден"}, status_code=404)
        return {"success": True}
    finally:
        conn.close()



@router.delete("/courses/{course_id}")
async def admin_delete_course(course_id: int, request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM courses WHERE id = %s", (course_id,))
        conn.commit()
        if cursor.rowcount == 0:
            return JSONResponse({"error": "Курс не найден"}, status_code=404)
        return {"success": True}
    finally:
        conn.close()


# 👥 Пользователи: GET /api/admin/users
@router.get("/users")
async def admin_get_users(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, username, is_admin, created_at FROM users ORDER BY created_at DESC")
        users = cursor.fetchall()
        return {"users": users}
    finally:
        conn.close()


# ⚠️ Пользователи: DELETE /api/admin/users/{user_id}
@router.delete("/users/{user_id}")
async def admin_delete_user(user_id: int, request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT username FROM users WHERE id = %s", (user_id,))
        user = cursor.fetchone()
        if not user:
            return JSONResponse({"error": "Пользователь не найден"}, status_code=404)

        # Нельзя удалить самого себя
        session_id = request.cookies.get("session_id")
        current_username = SESSIONS.get(session_id)
        if current_username == user["username"]:
            return JSONResponse({"error": "Нельзя удалить себя"}, status_code=400)

        cursor.execute("DELETE FROM users WHERE id = %s", (user_id,))
        conn.commit()
        return {"success": True}
    finally:
        conn.close()


@router.post("/add-quiz")
async def add_quiz(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    try:
        data = await request.json()
    except Exception as e:
        print("❌ Ошибка парсинга JSON:", str(e))
        return JSONResponse({"error": "Некорректные данные JSON"}, status_code=400)

    print("📥 Получены данные:", data)  # 🔍 Логируем вход

    page_id = data.get("page_id")
    if not page_id:
        print("❌ Не указан page_id")
        return JSONResponse({"error": "Не указан page_id"}, status_code=400)

    raw_questions = data.get("questions") or data
    if isinstance(raw_questions, list):
        questions = raw_questions
    else:
        questions = [raw_questions]

    if not isinstance(questions, list) or len(questions) == 0:
        return JSONResponse({"error": "Нужен хотя бы один вопрос"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        inserted_count = 0

        for i, question in enumerate(questions):
            q_text = question.get("question")
            q_type = question.get("type", "single")
            options = question.get("options", [])
            correct_answer = question.get("correct_answer")

            print(f"🔹 Обрабатываем вопрос {i+1}: {q_text}, тип: {q_type}")  # 🔍

            if not q_text:
                print("⚠️ Пропущен: пустой текст")
                continue

            # 🔥 Проверим, что запрос выполняется
            try:
                cursor.execute(
                    "INSERT INTO quizzes (lesson_page_id, question, question_type) VALUES (%s, %s, %s) RETURNING id",
                    (page_id, q_text, q_type)
                )
                result = cursor.fetchone()
                if result is None:
                    print("❌ INSERT не вернул id Возможно, ошибка в столбце или данных")
                    continue
                quiz_id = result["id"]
                print(f"✅ Вопрос добавлен с quiz_id = {quiz_id}")  # ✅
                inserted_count += 1
            except Exception as e:
                print(f"❌ Ошибка вставки вопроса: {e}")
                continue

            if q_type in ["single", "multiple"]:
                for j, option in enumerate(options):
                    opt_text = option.get("text", "").strip()
                    is_correct = option.get("is_correct", False)
                    if not opt_text:
                        print(f"⚠️ Пропущен вариант {j+1}: пустой текст")
                        continue
                    try:
                        cursor.execute(
                            "INSERT INTO quiz_options (quiz_id, option_text, is_correct) VALUES (%s, %s, %s)",
                            (quiz_id, opt_text, is_correct)
                        )
                        print(f"✅ Добавлен вариант: {opt_text}, is_correct={is_correct}")
                    except Exception as e:
                        print(f"❌ Ошибка вставки варианта: {e}")

            elif q_type == "text" and correct_answer:
                try:
                    cursor.execute(
                        "INSERT INTO quiz_answers (quiz_id, correct_answer) VALUES (%s, %s)",
                        (quiz_id, correct_answer)
                    )
                    print(f"✅ Добавлен текстовый ответ: {correct_answer}")
                except Exception as e:
                    print(f"❌ Ошибка вставки текстового ответа: {e}")

        conn.commit()
        print(f"✅ Успешно добавлено вопросов: {inserted_count}")
        return JSONResponse({"success": True, "message": f"Добавлено вопросов: {inserted_count}"}, status_code=200)

    except Exception as e:
        print(f"❌ Критическая ошибка: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()



@router.get("/all-tasks")
async def get_all_tasks(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, title, description, created_at 
            FROM tasks 
            ORDER BY created_at DESC
        """)
        tasks = cursor.fetchall()

        return {"tasks": [
            {
                "id": task["id"],
                "title": task["title"],
                "description": task["description"],
                "created_at": task["created_at"]
            }
            for task in tasks
        ]}
    except Exception as e:
        print(f"Ошибка при загрузке задач: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()



@router.get("/quiz/{page_id}")
async def admin_get_quiz(page_id: int, request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        print(f"🔍 Запрос: SELECT * FROM quizzes WHERE lesson_page_id = {page_id}")  # 🔍
        cursor.execute("""
            SELECT id, question, question_type 
            FROM quizzes 
            WHERE lesson_page_id = %s 
            ORDER BY id
        """, (page_id,))
        questions = cursor.fetchall()
        print(f"📊 Найдено вопросов: {len(questions)}")  # 🔍

        result = []
        for q in questions:
            print(f"🔹 Обработка вопроса: {q['id']} — {q['question']}")  # 🔍
            question_data = dict(q)

            if q["question_type"] in ["single", "multiple"]:
                cursor.execute("""
                    SELECT id, option_text, is_correct 
                    FROM quiz_options 
                    WHERE quiz_id = %s 
                    ORDER BY id
                """, (q["id"],))
                options = cursor.fetchall()
                print(f"   ✅ Найдено вариантов: {len(options)}")  # 🔍
                question_data["options"] = [
                    {"id": opt["id"], "text": opt["option_text"], "is_correct": opt["is_correct"]}
                    for opt in options
                ]

            elif q["question_type"] == "text":
                cursor.execute("""
                    SELECT correct_answer 
                    FROM quiz_answers 
                    WHERE quiz_id = %s
                """, (q["id"],))
                answer = cursor.fetchone()
                question_data["correct_answer"] = answer["correct_answer"] if answer else ""

            result.append(question_data)

        print(f"📤 Отправляем {len(result)} вопросов")  # 🔍
        return {"questions": result}

    except Exception as e:
        print(f"❌ Ошибка при загрузке тестов для админки: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


# 🚫 Удаление страницы урока
@router.post("/delete-page")
async def admin_delete_page(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    try:
        data = await request.json()
        page_id = data.get("page_id")
        if not page_id:
            return JSONResponse({"error": "Не указан ID страницы"}, status_code=400)

        conn = get_db_connection()
        try:
            cursor = conn.cursor()

            # 🔍 Проверим, существует ли страница
            cursor.execute("SELECT id FROM lesson_pages WHERE id = %s", (page_id,))
            if not cursor.fetchone():
                return JSONResponse({"error": "Страница не найдена"}, status_code=404)

            # 🧹 Удаляем всё, что связано со страницей в правильном порядке
            # 1. Удаляем прогресс пользователей
            cursor.execute("DELETE FROM user_progress WHERE page_id = %s", (page_id,))

            # 2. Удаляем результаты тестов
            cursor.execute("DELETE FROM user_quiz_results WHERE page_id = %s", (page_id,))

            # 3. Удаляем ответы на тесты
            cursor.execute(
                "DELETE FROM quiz_answers WHERE quiz_id IN (SELECT id FROM quizzes WHERE lesson_page_id = %s)",
                (page_id,))

            # 4. Удаляем варианты ответов
            cursor.execute(
                "DELETE FROM quiz_options WHERE quiz_id IN (SELECT id FROM quizzes WHERE lesson_page_id = %s)",
                (page_id,))

            # 5. Удаляем вопросы тестов
            cursor.execute("DELETE FROM quizzes WHERE lesson_page_id = %s", (page_id,))

            # 6. Удаляем саму страницу
            cursor.execute("DELETE FROM lesson_pages WHERE id = %s", (page_id,))

            conn.commit()
            return JSONResponse({"success": "Страница и всё её содержимое удалены"})
        finally:
            conn.close()

    except Exception as e:
        print("Ошибка при удалении страницы:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)


# 🚫 Удаление урока (все страницы + сам урок)
@router.delete("/lessons/{lesson_id}")
async def admin_delete_lesson(lesson_id: int, request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # 🔍 Проверим, существует ли урок
        cursor.execute("SELECT id FROM lessons WHERE id = %s", (lesson_id,))
        if not cursor.fetchone():
            return JSONResponse({"error": "Урок не найден"}, status_code=404)

        # 🧹 Удаляем все страницы урока → каскадно удалятся тесты, задачи и т.д.
        cursor.execute("DELETE FROM lesson_pages WHERE lesson_id = %s", (lesson_id,))
        # Удаляем сам урок
        cursor.execute("DELETE FROM lessons WHERE id = %s", (lesson_id,))

        conn.commit()
        return JSONResponse({"success": "Урок и все его страницы удалены"})
    except Exception as e:
        print("Ошибка при удалении урока:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


# 🚫 Удаление ВСЕХ вопросов теста на странице (очистка теста)
@router.post("/clear-quiz")
async def admin_clear_quiz(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    try:
        data = await request.json()
        page_id = data.get("page_id")
        if not page_id:
            return JSONResponse({"error": "Не указан ID страницы"}, status_code=400)

        conn = get_db_connection()
        try:
            cursor = conn.cursor()

            # 🔍 Проверим, есть ли такая страница
            cursor.execute("SELECT id FROM lesson_pages WHERE id = %s", (page_id,))
            if not cursor.fetchone():
                return JSONResponse({"error": "Страница не найдена"}, status_code=404)

            # 🧹 Удаляем все данные теста
            cursor.execute("DELETE FROM quiz_answers WHERE quiz_id IN (SELECT id FROM quizzes WHERE lesson_page_id = %s)", (page_id,))
            cursor.execute("DELETE FROM quiz_options WHERE quiz_id IN (SELECT id FROM quizzes WHERE lesson_page_id = %s)", (page_id,))
            cursor.execute("DELETE FROM quizzes WHERE lesson_page_id = %s", (page_id,))

            conn.commit()
            return JSONResponse({"success": "Все вопросы теста удалены"})
        finally:
            conn.close()

    except Exception as e:
        print("Ошибка при очистке теста:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)

@router.post("/update-lesson")
async def update_lesson(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    form = await request.form()
    lesson_id = form.get("lesson_id")
    title = form.get("title")

    if not lesson_id or not title:
        return JSONResponse({"error": "Не указан ID урока или название"}, status_code=400)

    if len(title.strip()) < 2:
        return JSONResponse({"error": "Название слишком короткое"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE lessons SET title = %s WHERE id = %s",
            (title.strip(), lesson_id)
        )
        conn.commit()

        if cursor.rowcount == 0:
            return JSONResponse({"error": "Урок не найден"}, status_code=404)

        return JSONResponse({"success": True})
    except Exception as e:
        print("Ошибка при обновлении урока:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.post("/update-page")
async def update_page(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    form = await request.form()
    page_id = form.get("page_id")
    title = form.get("title")
    content = form.get("content", "")
    task_id = form.get("task_id")

    if not page_id or not title:
        return JSONResponse({"error": "Не хватает данных"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Проверим, существует ли страница
        cursor.execute("SELECT id FROM lesson_pages WHERE id = %s", (page_id,))
        if not cursor.fetchone():
            return JSONResponse({"error": "Страница не найдена"}, status_code=404)

        # Обновляем
        cursor.execute("""
            UPDATE lesson_pages 
            SET title = %s, content = %s, task_id = %s
            WHERE id = %s
        """, (title, content, task_id, page_id))

        conn.commit()
        return JSONResponse({"success": True})
    except Exception as e:
        print("Ошибка при обновлении страницы:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.post("/delete-topic")
async def admin_delete_topic(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    try:
        data = await request.json()
        topic_id = data.get("topic_id")
        if not topic_id:
            return JSONResponse({"error": "Не указан ID темы"}, status_code=400)

        conn = get_db_connection()
        try:
            cursor = conn.cursor()

            # Проверим, существует ли тема
            cursor.execute("SELECT id FROM topics WHERE id = %s", (topic_id,))
            if not cursor.fetchone():
                return JSONResponse({"error": "Тема не найдена"}, status_code=404)

            # Удаляем уроки → каскадно удалятся страницы, тесты и т.д.
            cursor.execute("DELETE FROM lesson_pages WHERE lesson_id IN (SELECT id FROM lessons WHERE topic_id = %s)", (topic_id,))
            cursor.execute("DELETE FROM lessons WHERE topic_id = %s", (topic_id,))
            cursor.execute("DELETE FROM topics WHERE id = %s", (topic_id,))

            conn.commit()
            return JSONResponse({"success": "Тема и все её уроки удалены"})
        finally:
            conn.close()

    except Exception as e:
        print("Ошибка при удалении темы:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)

@router.post("/update-topic")
async def admin_update_topic(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    form = await request.form()
    topic_id = form.get("topic_id")
    title = form.get("title")

    if not topic_id or not title:
        return JSONResponse({"error": "Не указан topic_id или title"}, status_code=400)

    if len(title.strip()) < 2:
        return JSONResponse({"error": "Название темы слишком короткое"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE topics SET title = %s WHERE id = %s",
            (title.strip(), topic_id)
        )
        conn.commit()

        if cursor.rowcount == 0:
            return JSONResponse({"error": "Тема не найдена"}, status_code=404)

        return JSONResponse({"success": True})
    except Exception as e:
        print("Ошибка при обновлении темы:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.post("/create-course")
async def create_course(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    form = await request.form()
    title = form.get("title", "").strip()
    description = form.get("description", "").strip()

    if not title:
        return JSONResponse({"error": "Название обязательно"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO courses (title, description) VALUES (%s, %s) RETURNING id",
            (title, description)
        )
        course_id = cursor.fetchone()["id"]
        conn.commit()
        return JSONResponse({
            "success": True,
            "course_id": course_id,
            "message": "Курс создан"
        })
    except Exception as e:
        print(f"Ошибка создания курса: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.post("/add-topic")
async def add_topic(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    form = await request.form()
    course_id = int(form.get("course_id"))
    title = form.get("title", "").strip()

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO topics (course_id, title) VALUES (%s, %s)",
            (course_id, title)
        )
        conn.commit()
        return JSONResponse({"success": True})
    except Exception as e:
        print(f"Ошибка добавления темы: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.post("/add-lesson")
async def add_lesson(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    form = await request.form()
    topic_id = int(form.get("topic_id"))
    title = form.get("title", "").strip()

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO lessons (topic_id, title) VALUES (%s, %s)",
            (topic_id, title)
        )
        conn.commit()
        return JSONResponse({"success": True})
    except Exception as e:
        print(f"Ошибка добавления урока: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.post("/add-page")
async def add_page(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = None
    try:
        form = await request.form()
        lesson_id = form.get("lesson_id")
        page_type = form.get("page_type")
        title = form.get("title", "").strip()
        content = form.get("content", "")
        task_id = form.get("task_id")

        if not lesson_id or not page_type or not title:
            return JSONResponse({"error": "Не все обязательные поля заполнены"}, status_code=400)

        conn = get_db_connection()
        cursor = conn.cursor()

        # Получаем максимальную позицию в уроке
        cursor.execute("SELECT MAX(position) as max_position FROM lesson_pages WHERE lesson_id = %s", (lesson_id,))
        max_position = cursor.fetchone()["max_position"]
        new_position = (max_position or 0) + 1  # Если страниц нет, начинаем с 1

        cursor.execute(
            "INSERT INTO lesson_pages (lesson_id, page_type, title, content, task_id, position) "
            "VALUES (%s, %s, %s, %s, %s, %s) RETURNING id",
            (lesson_id, page_type, title, content, task_id, new_position)
        )

        page_id = cursor.fetchone()["id"]
        conn.commit()

        return JSONResponse({
            "success": True,
            "page_id": page_id,
            "message": "Страница успешно добавлена"
        })

    except Exception as e:
        print(f"Ошибка при добавлении страницы: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        if conn:
            conn.close()

@router.post("/update-course")
async def update_course(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = None
    try:
        form = await request.form()
        course_id = form.get("course_id")
        title = form.get("title", "").strip()

        if not course_id or not title:
            return JSONResponse({"error": "ID курса и название обязательны"}, status_code=400)

        conn = get_db_connection()
        cursor = conn.cursor()

        # Проверяем существование курса
        cursor.execute("SELECT id FROM courses WHERE id = %s", (course_id,))
        if not cursor.fetchone():
            return JSONResponse({"error": "Курс не найден"}, status_code=404)

        # Обновляем название курса
        cursor.execute(
            "UPDATE courses SET title = %s WHERE id = %s",
            (title, course_id)
        )

        conn.commit()
        return JSONResponse({"success": "Название курса обновлено"})

    except Exception as e:
        print(f"Ошибка при обновлении курса: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        if conn:
            conn.close()

# 📌 Удаление курса
@router.post("/delete-course")
async def delete_course(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = None
    try:
        data = await request.json()
        course_id = data.get("course_id")

        if not course_id:
            return JSONResponse({"error": "Не указан ID курса"}, status_code=400)

        conn = get_db_connection()
        cursor = conn.cursor()

        # Проверяем существование курса
        cursor.execute("SELECT id FROM courses WHERE id = %s", (course_id,))
        if not cursor.fetchone():
            return JSONResponse({"error": "Курс не найден"}, status_code=404)

        # Получаем все ID страниц уроков этого курса для удаления прогресса
        cursor.execute("""
            SELECT lp.id 
            FROM lesson_pages lp
            JOIN lessons l ON lp.lesson_id = l.id
            JOIN topics t ON l.topic_id = t.id
            WHERE t.course_id = %s
        """, (course_id,))
        page_ids = [row["id"] for row in cursor.fetchall()]

        # Удаляем связанные данные в правильном порядке
        if page_ids:
            # 1. Удаляем прогресс пользователей по страницам
            cursor.execute("""
                DELETE FROM user_progress 
                WHERE page_id = ANY(%s)
            """, (page_ids,))

            # 2. Удаляем результаты тестов
            cursor.execute("""
                DELETE FROM user_quiz_results 
                WHERE page_id = ANY(%s)
            """, (page_ids,))

        # 3. Удаляем ответы на тесты
        cursor.execute("""
            DELETE FROM quiz_answers 
            WHERE quiz_id IN (
                SELECT q.id 
                FROM quizzes q
                JOIN lesson_pages lp ON q.lesson_page_id = lp.id
                JOIN lessons l ON lp.lesson_id = l.id
                JOIN topics t ON l.topic_id = t.id
                WHERE t.course_id = %s
            )
        """, (course_id,))

        # 4. Удаляем варианты ответов тестов
        cursor.execute("""
            DELETE FROM quiz_options 
            WHERE quiz_id IN (
                SELECT q.id 
                FROM quizzes q
                JOIN lesson_pages lp ON q.lesson_page_id = lp.id
                JOIN lessons l ON lp.lesson_id = l.id
                JOIN topics t ON l.topic_id = t.id
                WHERE t.course_id = %s
            )
        """, (course_id,))

        # 5. Удаляем вопросы тестов
        cursor.execute("""
            DELETE FROM quizzes 
            WHERE lesson_page_id IN (
                SELECT lp.id 
                FROM lesson_pages lp
                JOIN lessons l ON lp.lesson_id = l.id
                JOIN topics t ON l.topic_id = t.id
                WHERE t.course_id = %s
            )
        """, (course_id,))

        # 6. Удаляем страницы уроков
        cursor.execute("""
            DELETE FROM lesson_pages 
            WHERE lesson_id IN (
                SELECT l.id 
                FROM lessons l
                JOIN topics t ON l.topic_id = t.id
                WHERE t.course_id = %s
            )
        """, (course_id,))

        # 7. Удаляем уроки
        cursor.execute("""
            DELETE FROM lessons 
            WHERE topic_id IN (
                SELECT id FROM topics WHERE course_id = %s
            )
        """, (course_id,))

        # 8. Удаляем темы
        cursor.execute("DELETE FROM topics WHERE course_id = %s", (course_id,))

        # 9. Удаляем сам курс
        cursor.execute("DELETE FROM courses WHERE id = %s", (course_id,))

        conn.commit()
        return JSONResponse({"success": "Курс и все связанные данные удалены"})

    except Exception as e:
        print(f"Ошибка при удалении курса: {e}")
        if conn:
            conn.rollback()
        return JSONResponse({"error": "Ошибка сервера при удалении курса"}, status_code=500)
    finally:
        if conn:
            conn.close()

@router.post("/update-quiz")
async def update_quiz(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = None
    try:
        data = await request.json()
        quiz_id = data.get("id")
        question = data.get("question", "").strip()
        question_type = data.get("question_type")
        options = data.get("options", [])
        correct_answer = data.get("correct_answer", "").strip()

        if not all([quiz_id, question, question_type]):
            return JSONResponse({"error": "Не все обязательные поля заполнены"}, status_code=400)

        conn = get_db_connection()
        cursor = conn.cursor()

        # Обновляем основной вопрос (БЕЗ correct_answer - этого столбца нет в таблице)
        cursor.execute(
            "UPDATE quizzes SET question = %s, question_type = %s WHERE id = %s",
            (question, question_type, quiz_id)
        )

        # Удаляем старые варианты ответов
        cursor.execute("DELETE FROM quiz_options WHERE quiz_id = %s", (quiz_id,))

        # Для текстовых вопросов обновляем/добавляем правильный ответ в quiz_answers
        if question_type == "text":
            # Удаляем старый ответ если есть
            cursor.execute("DELETE FROM quiz_answers WHERE quiz_id = %s", (quiz_id,))
            # Добавляем новый правильный ответ
            if correct_answer:
                cursor.execute(
                    "INSERT INTO quiz_answers (quiz_id, correct_answer) VALUES (%s, %s)",
                    (quiz_id, correct_answer)
                )
        else:
            # Для вопросов с вариантами - добавляем варианты
            for option in options:
                cursor.execute(
                    "INSERT INTO quiz_options (quiz_id, option_text, is_correct) VALUES (%s, %s, %s)",
                    (quiz_id, option["text"].strip(), option["correct"])
                )

        conn.commit()
        return JSONResponse({"success": "Вопрос обновлен"})

    except Exception as e:
        print(f"Ошибка при обновлении вопроса: {e}")
        if conn:
            conn.rollback()
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        if conn:
            conn.close()