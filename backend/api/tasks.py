from fastapi import APIRouter, Request, Form, Depends, HTTPException
from fastapi.responses import JSONResponse
from backend.database import get_db_connection
from backend.dependencies import get_current_user
from backend.utils import run_code_safely

router = APIRouter()

@router.get("/api/tasks")
async def get_tasks():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, title, description FROM tasks ORDER BY id")
        tasks = cursor.fetchall()
        return {"tasks": [{"id": t["id"], "title": t["title"], "description": t["description"]} for t in tasks]}
    except Exception as e:
        print(f"Ошибка получения задач: {e}")
        return {"error": "Ошибка сервера"}
    finally:
        conn.close()

@router.get("/api/task/{task_id}")
async def get_task(task_id: int):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT id, title, description FROM tasks WHERE id = %s", (task_id,))
        task = cursor.fetchone()
        if not task:
            return {"error": "Задача не найдена"}
        cursor.execute("SELECT input, expected FROM test_cases WHERE task_id = %s", (task_id,))
        examples = cursor.fetchall()
        return {
            "task": {"id": task["id"], "title": task["title"], "description": task["description"]},
            "examples": [dict(ex) for ex in examples]
        }
    except Exception as e:
        print(f"Ошибка получения задачи: {e}")
        return {"error": "Ошибка сервера"}
    finally:
        conn.close()

# 📌 Добавить задачу (только админ)
@router.post("/api/add-task")
async def add_task(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    form = await request.form()
    title = form.get("title", "").strip()
    description = form.get("description", "").strip()

    if not title or not description:
        return JSONResponse({"error": "Название и описание обязательны"}, status_code=400)

    # Собираем тесты
    test_cases = []
    i = 0
    while True:
        input_key = f"input_data_{i}"
        output_key = f"expected_output_{i}"
        inp = form.get(input_key)
        exp = form.get(output_key)

        if inp is None or exp is None:
            break

        test_cases.append({"input": inp.strip(), "expected": exp.strip()})
        i += 1

    if len(test_cases) == 0:
        return JSONResponse({"error": "Минимум один тест обязателен"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO tasks (title, description) VALUES (%s, %s) RETURNING id",
            (title, description)
        )
        task_id = cursor.fetchone()["id"]

        for test in test_cases:
            cursor.execute(
                "INSERT INTO test_cases (task_id, input, expected) VALUES (%s, %s, %s)",
                (task_id, test["input"], test["expected"])
            )

        conn.commit()
        return JSONResponse({
            "success": True,
            "task_id": task_id,
            "message": "Задача успешно добавлена"
        })

    except Exception as e:
        print("Ошибка при добавлении задачи:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


# 📌 Редактирование задачи — получение
@router.get("/api/task/{task_id}/edit")
async def get_task_for_edit(task_id: int, request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, title, description FROM tasks WHERE id = %s", (task_id,)
        )
        task = cursor.fetchone()
        if not task:
            return JSONResponse({"error": "Задача не найдена"}, status_code=404)

        cursor.execute(
            "SELECT id, input, expected FROM test_cases WHERE task_id = %s", (task_id,)
        )
        tests = cursor.fetchall()

        return {
            "task": {"id": task["id"], "title": task["title"], "description": task["description"]},
            "tests": [{"id": t["id"], "input": t["input"], "expected_output": t["expected"]} for t in tests]
        }
    except Exception as e:
        print(f"Ошибка получения задачи для редактирования: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


# 📌 Обновить задачу
@router.post("/api/update-task")
async def update_task(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    form = await request.form()
    task_id = form.get("task_id")
    title = form.get("title", "").strip()
    description = form.get("description", "").strip()

    if not title or not description:
        return JSONResponse({"error": "Заполните все поля"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE tasks SET title = %s, description = %s WHERE id = %s",
            (title, description, task_id)
        )
        cursor.execute("DELETE FROM test_cases WHERE task_id = %s", (task_id,))

        index = 0
        while f"input_data_{index}" in form:
            inp = form[f"input_data_{index}"].strip()
            exp = form[f"expected_output_{index}"].strip()
            if inp and exp:
                cursor.execute(
                    "INSERT INTO test_cases (task_id, input, expected) VALUES (%s, %s, %s)",
                    (task_id, inp, exp)
                )
            index += 1

        conn.commit()
        return JSONResponse({"success": "Задача обновлена!"})

    except Exception as e:
        print("Ошибка при обновлении задачи:", str(e))
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


# 📌 Удалить задачу
@router.post("/api/delete-task")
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
        cursor.execute("DELETE FROM test_cases WHERE task_id = %s", (task_id,))
        cursor.execute("DELETE FROM tasks WHERE id = %s", (task_id,))
        conn.commit()
        return JSONResponse({"success": "Задача удалена"})
    except Exception as e:
        print(f"Ошибка удаления задачи: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


# 📌 Проверка решения
@router.post("/api/check-solution")
async def check_solution(request: Request):
    user = get_current_user(request)
    if not user:
        return JSONResponse({"error": "Требуется вход"}, status_code=401)

    form = await request.form()
    task_id = int(form.get("task_id"))
    code = form.get("code", "").strip()

    if not code:
        return JSONResponse({"error": "Код не может быть пустым"}, status_code=400)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT input, expected FROM test_cases WHERE task_id = %s", (task_id,))
        tests = cursor.fetchall()

        if not tests:
            return JSONResponse({"error": "Нет тестов для этой задачи"}, status_code=404)

        results = []
        passed = 0

        for test in tests:
            inp, expected = test["input"], test["expected"]
            output = run_code_safely(code, inp).strip()
            expected = expected.strip()

            # Убираем лишние пробелы и переносы строк для сравнения
            clean_output = output.replace('\r\n', '\n').replace('\r', '\n').strip()
            clean_expected = expected.replace('\r\n', '\n').replace('\r', '\n').strip()

            status = clean_output == clean_expected
            if status:
                passed += 1

            results.append({
                "input": inp,
                "expected": expected,
                "output": output,
                "passed": status
            })

        # Сохраняем попытку
        cursor.execute(
            "INSERT INTO attempts (username, task_id, code, passed, total_tests, submitted_at) "
            "VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP)",
            (user["username"], task_id, code, passed, len(tests))
        )
        conn.commit()

        return {
            "results": results,
            "passed": passed,
            "total": len(tests),
            "status": "passed" if passed == len(tests) else "failed"
        }

    except Exception as e:
        print(f"Ошибка проверки решения: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()


@router.get("/api/user/task-status/{task_id}")
async def get_user_task_status(task_id: int, request: Request):
    user = get_current_user(request)
    if not user:
        return JSONResponse({"error": "Требуется авторизация"}, status_code=401)

    username = user.get("username")
    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Проверяем, выполнена ли задача (все тесты пройдены)
        cursor.execute("""
            SELECT COUNT(*) as total_tests 
            FROM test_cases 
            WHERE task_id = %s
        """, (task_id,))
        total_tests = cursor.fetchone()["total_tests"]

        cursor.execute("""
            SELECT passed, total_tests 
            FROM attempts 
            WHERE username = %s AND task_id = %s 
            ORDER BY submitted_at DESC 
            LIMIT 1
        """, (username, task_id))

        latest_attempt = cursor.fetchone()
        if latest_attempt and latest_attempt["passed"] == total_tests:
            return {"completed": True}
        else:
            return {"completed": False}

    except Exception as e:
        print(f"Ошибка проверки статуса задачи: {e}")
        return {"completed": False}
    finally:
        conn.close()


# 📌 Обновление позиции страницы
@router.post("/api/admin/update-page-position")
async def update_page_position(request: Request):
    user = get_current_user(request)
    if not user or not user["is_admin"]:
        return JSONResponse({"error": "Доступ запрещён"}, status_code=403)

    conn = None
    try:
        data = await request.json()
        page_id = data.get("page_id")
        new_position = data.get("new_position")
        lesson_id = data.get("lesson_id")

        if not all([page_id, new_position, lesson_id]):
            return JSONResponse({"error": "Не все параметры указаны"}, status_code=400)

        conn = get_db_connection()
        cursor = conn.cursor()

        # Получаем текущую позицию страницы
        cursor.execute("SELECT position FROM lesson_pages WHERE id = %s", (page_id,))
        current_position_result = cursor.fetchone()
        if not current_position_result:
            return JSONResponse({"error": "Страница не найдена"}, status_code=404)

        current_position = current_position_result["position"]

        if current_position < new_position:
            # Сдвигаем другие страницы вниз
            cursor.execute("""
                UPDATE lesson_pages 
                SET position = position - 1 
                WHERE lesson_id = %s AND position > %s AND position <= %s
            """, (lesson_id, current_position, new_position))
        else:
            # Сдвигаем другие страницы вверх
            cursor.execute("""
                UPDATE lesson_pages 
                SET position = position + 1 
                WHERE lesson_id = %s AND position >= %s AND position < %s
            """, (lesson_id, new_position, current_position))

        # Устанавливаем новую позицию для текущей страницы
        cursor.execute("""
            UPDATE lesson_pages 
            SET position = %s 
            WHERE id = %s
        """, (new_position, page_id))

        conn.commit()
        return JSONResponse({"success": "Порядок страниц обновлен"})

    except Exception as e:
        print(f"Ошибка при обновлении позиции страницы: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        if conn:
            conn.close()