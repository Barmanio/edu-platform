from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from backend.database import get_db_connection
from backend.dependencies import get_current_user

router = APIRouter()

@router.get("/api/profile")
async def get_profile(request: Request):
    user = get_current_user(request)
    if not user:
        return JSONResponse({"error": "Unauthorized"}, status_code=401)

    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Основная статистика
        cursor.execute("""
            SELECT 
                COUNT(DISTINCT task_id) as solved_tasks,
                COUNT(*) as attempts
            FROM attempts 
            WHERE username = %s
        """, (user["username"],))
        stats = cursor.fetchone()

        # История решений задач
        cursor.execute("""
            WITH latest_attempts AS (
                SELECT 
                    task_id,
                    MAX(submitted_at) as max_submitted_at
                FROM attempts 
                WHERE username = %s
                GROUP BY task_id
            )
            SELECT 
                a.task_id,
                a.passed as passed_tests,
                a.total_tests,
                a.submitted_at,
                CASE 
                    WHEN a.passed = a.total_tests THEN 'passed'
                    WHEN a.passed > 0 THEN 'partial'
                    ELSE 'failed'
                END as status,
                t.title
            FROM attempts a
            JOIN latest_attempts la ON a.task_id = la.task_id AND a.submitted_at = la.max_submitted_at
            JOIN tasks t ON a.task_id = t.id
            WHERE a.username = %s
            ORDER BY a.submitted_at DESC
        """, (user["username"], user["username"]))
        tasks_data = cursor.fetchall()

        # Статистика по курсам
        cursor.execute("""
            SELECT 
                c.id,
                c.title,
                COUNT(DISTINCT lp.id) as total_pages,
                COUNT(DISTINCT up.page_id) as completed_pages,
                ROUND(
                    CASE 
                        WHEN COUNT(DISTINCT lp.id) > 0 THEN 
                            (COUNT(DISTINCT up.page_id) * 100.0 / COUNT(DISTINCT lp.id))
                        ELSE 0 
                    END, 1
                ) as completion_percentage
            FROM courses c
            LEFT JOIN topics t ON c.id = t.course_id
            LEFT JOIN lessons l ON t.id = l.topic_id
            LEFT JOIN lesson_pages lp ON l.id = lp.lesson_id
            LEFT JOIN user_progress up ON lp.id = up.page_id AND up.username = %s AND up.completed_at IS NOT NULL
            GROUP BY c.id, c.title
            HAVING COUNT(DISTINCT lp.id) > 0
            ORDER BY c.title
        """, (user["username"],))
        courses_data = cursor.fetchall()

        return {
            "user": {
                "username": user["username"],
                "is_admin": user["is_admin"]
            },
            "stats": {
                "solved_tasks": stats["solved_tasks"] or 0,
                "attempts": stats["attempts"] or 0
            },
            "tasks": [
                {
                    "task_id": row["task_id"],
                    "title": row["title"],
                    "status": row["status"],
                    "passed_tests": row["passed_tests"] or 0,
                    "total_tests": row["total_tests"]
                }
                for row in tasks_data
            ],
            "courses": [
                {
                    "id": row["id"],
                    "title": row["title"],
                    "total_pages": row["total_pages"] or 0,
                    "completed_pages": row["completed_pages"] or 0,
                    "completion_percentage": row["completion_percentage"] or 0
                }
                for row in courses_data
            ]
        }
    except Exception as e:
        print(f"Ошибка получения профиля: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()
