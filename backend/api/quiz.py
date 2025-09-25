from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from backend.database import get_db_connection
from backend.dependencies import get_current_user

router = APIRouter(prefix="/api", tags=["Пользовательские действия"])

@router.get("/user/quiz/{page_id}")
async def get_user_quiz(page_id: int):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, question, question_type FROM quizzes WHERE lesson_page_id = %s ORDER BY id",
            (page_id,)
        )
        quizzes = cursor.fetchall()

        result = []
        for quiz in quizzes:
            quiz_data = dict(quiz)

            if quiz['question_type'] in ['single', 'multiple']:
                cursor.execute(
                    "SELECT id, option_text, is_correct FROM quiz_options WHERE quiz_id = %s ORDER BY id",
                    (quiz['id'],)
                )
                options = cursor.fetchall()
                quiz_data['options'] = [dict(opt) for opt in options]

            elif quiz['question_type'] == 'text':
                cursor.execute(
                    "SELECT correct_answer FROM quiz_answers WHERE quiz_id = %s",
                    (quiz['id'],)
                )
                answer = cursor.fetchone()
                quiz_data['correct_answer'] = answer['correct_answer'] if answer else ""

            result.append(quiz_data)

        return {"quizzes": result}
    except Exception as e:
        print("Ошибка при получении тестов:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


@router.post("/check-quiz-answers")
async def check_quiz_answers(request: Request):
    try:
        data = await request.json()
    except Exception as e:
        print(f"❌ Ошибка парсинга JSON: {e}")
        return JSONResponse({"error": "Некорректный JSON"}, status_code=400)

    # Поддерживаем оба формата для обратной совместимости
    page_id = data.get("page_id") or data.get("pageId")
    user_answers = data.get("answers", {})

    # Если пришел ответ на один вопрос (старый формат)
    if "answer" in data and not user_answers:
        user_answers = {"1": data["answer"]}  # Предполагаем, что это первый вопрос

    if not page_id:
        return JSONResponse({"error": "Не указан page_id"}, status_code=400)

    # Проверяем авторизацию
    user = get_current_user(request)
    if not user:
        return JSONResponse({"error": "Требуется авторизация"}, status_code=401)

    username = user.get("username")
    if not username:
        return JSONResponse({"error": "Неизвестный пользователь"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Получаем все вопросы для страницы
        cursor.execute("""
            SELECT q.id, q.question_type, qa.correct_answer
            FROM quizzes q
            LEFT JOIN quiz_answers qa ON q.id = qa.quiz_id
            WHERE q.lesson_page_id = %s
            ORDER BY q.id
        """, (page_id,))
        questions = cursor.fetchall()

        if not questions:
            return JSONResponse({"error": "Нет вопросов на этой странице"}, status_code=404)

        results = []
        correct_count = 0

        for q in questions:
            q_id = str(q["id"])
            user_answer = user_answers.get(q_id)
            correct_answer = q["correct_answer"]
            is_correct = False

            # Обрабатываем разные типы вопросов
            if q["question_type"] == "text" and correct_answer:
                # Текстовый ответ - сравниваем без учета регистра и пробелов
                is_correct = (user_answer and user_answer.strip().lower() ==
                              correct_answer.strip().lower())

            elif q["question_type"] in ["single", "multiple"]:
                # Для одиночного и множественного выбора
                cursor.execute("""
                    SELECT id FROM quiz_options
                    WHERE quiz_id = %s AND is_correct = TRUE
                    ORDER BY id
                """, (q["id"],))
                correct_options = cursor.fetchall()
                correct_ids = sorted([str(opt["id"]) for opt in correct_options])

                # Обрабатываем ответ пользователя
                if q["question_type"] == "single":
                    # Если пришёл массив — берём первый элемент
                    if isinstance(user_answer, list):
                        user_answer = user_answer[0] if user_answer else None
                    user_answer_ids = [str(user_answer)] if user_answer is not None else []
                else:
                    # multiple — ожидаем массив
                    if isinstance(user_answer, list):
                        user_answer_ids = [str(opt_id) for opt_id in user_answer]
                    else:
                        user_answer_ids = [str(user_answer)] if user_answer is not None else []

                user_ids = sorted(user_answer_ids)
                is_correct = correct_ids == user_ids

            results.append({
                "quiz_id": q["id"],
                "is_correct": is_correct,
                "user_answer": user_answer,
                "correct_answer": correct_answer
            })

            if is_correct:
                correct_count += 1

        total = len(questions)
        passed = correct_count == total

        # Сохраняем результаты в базу
        try:
            cursor.execute("""
                INSERT INTO user_quiz_results
                (username, page_id, correct_count, total_count, passed, submitted_at)
                VALUES (%s, %s, %s, %s, %s, NOW())
                ON CONFLICT (username, page_id)
                DO UPDATE SET
                correct_count = EXCLUDED.correct_count,
                total_count = EXCLUDED.total_count,
                passed = EXCLUDED.passed,
                submitted_at = NOW()
            """, (username, page_id, correct_count, total, passed))
            conn.commit()
        except Exception as e:
            print(f"⚠️ Не удалось сохранить результаты в базу: {e}")
            # Продолжаем выполнение, даже если сохранение не удалось

        return JSONResponse({
            "results": results,
            "correct": correct_count,
            "total": total,
            "passed": passed,
            "score": f"{correct_count}/{total}"
        })

    except Exception as e:
        print(f"❌ Ошибка при проверке ответов: {e}")
        import traceback
        traceback.print_exc()
        return JSONResponse({"error": "Внутренняя ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.post("/complete-page")
async def complete_page(request: Request):
    user = get_current_user(request)
    if not user:
        return JSONResponse({"error": "Требуется авторизация"}, status_code=401)

    try:
        data = await request.json()
    except:
        return JSONResponse({"error": "Некорректный JSON"}, status_code=400)

    page_id = data.get("page_id")
    if not page_id:
        return JSONResponse({"error": "Не указан page_id"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        username = user.get("username")
        if not username:
            return JSONResponse({"error": "Неизвестный пользователь"}, status_code=403)
        cursor.execute("SELECT id FROM users WHERE username = %s", (username,))
        user_record = cursor.fetchone()
        if not user_record:
            return JSONResponse({"error": "Пользователь не найден"}, status_code=404)

        user_id = user_record["id"]

        # Проверим, существует ли страница
        cursor.execute("SELECT id FROM lesson_pages WHERE id = %s", (page_id,))
        if not cursor.fetchone():
            return JSONResponse({"error": "Страница не найдена"}, status_code=404)

        # Обновим прогресс
        cursor.execute("""
            INSERT INTO user_progress (username, page_id, completed_at)
            VALUES (%s, %s, NOW())
            ON CONFLICT (username, page_id)
            DO UPDATE SET completed_at = EXCLUDED.completed_at
            WHERE user_progress.completed_at IS NULL
        """, (username, page_id))

        conn.commit()
        return JSONResponse({
            "success": True,
            "message": "Страница отмечена как пройденная"
        })

    except Exception as e:
        print("Ошибка при завершении страницы:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.get("/user/progress")
async def get_user_progress(request: Request):
    user = get_current_user(request)
    if not user:
        return JSONResponse({"error": "Требуется авторизация"}, status_code=401)

    username = user.get("username")
    if not username:
        return JSONResponse({"error": "Неизвестный пользователь"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Получаем все page_id, которые пользователь прошёл
        cursor.execute("""
            SELECT page_id
            FROM user_progress
            WHERE username = %s AND completed_at IS NOT NULL
            ORDER BY completed_at
        """, (username,))
        completed_pages = cursor.fetchall()
        completed_page_ids = [page["page_id"] for page in completed_pages]

        return JSONResponse({
            "completed_page_ids": completed_page_ids,
            "total_completed": len(completed_page_ids)
        })

    except Exception as e:
        print("Ошибка при получении прогресса пользователя:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.get("/user/quiz-result/{page_id}")
async def get_user_quiz_result(page_id: int, request: Request):
    user = get_current_user(request)
    if not user:
        return JSONResponse({"error": "Требуется авторизация"}, status_code=401)

    username = user.get("username")
    if not username:
        return JSONResponse({"error": "Неизвестный пользователь"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Читаем из user_quiz_results — именно туда мы сохраняем
        cursor.execute("""
            SELECT correct_count, total_count, passed, submitted_at
            FROM user_quiz_results
            WHERE username = %s AND page_id = %s
        """, (username, page_id))

        result = cursor.fetchone()
        if not result:
            return JSONResponse({"error": "Результат теста не найден"}, status_code=404)

        return {
            "passed": result["passed"],
            "correct": result["correct_count"],
            "total": result["total_count"],
            "submitted_at": result["submitted_at"]
        }

    except Exception as e:
        print(f"Ошибка при получении результатов теста: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()



