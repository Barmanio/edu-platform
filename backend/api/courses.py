from fastapi import APIRouter, Request, Form, Depends
from fastapi.responses import JSONResponse
from backend.database import get_db_connection
from backend.dependencies import get_current_user

router = APIRouter()


@router.get("/api/courses")
async def get_courses(request: Request):
    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        # Исправленный запрос с подсчетом уроков
        cursor.execute("""
            SELECT 
                c.id,
                c.title,
                c.description,
                c.created_at,
                COUNT(DISTINCT t.id) as total_topics,
                COUNT(DISTINCT l.id) as total_lessons,
                COUNT(DISTINCT lp.id) as total_pages
            FROM courses c
            LEFT JOIN topics t ON c.id = t.course_id
            LEFT JOIN lessons l ON t.id = l.topic_id
            LEFT JOIN lesson_pages lp ON l.id = lp.lesson_id
            GROUP BY c.id, c.title, c.description, c.created_at
            ORDER BY c.created_at DESC
        """)

        courses = cursor.fetchall()

        return {
            "courses": [
                {
                    "id": course["id"],
                    "title": course["title"],
                    "description": course["description"],
                    "created_at": course["created_at"],
                    "total_topics": course["total_topics"] or 0,
                    "total_lessons": course["total_lessons"] or 0,
                    "total_pages": course["total_pages"] or 0
                }
                for course in courses
            ]
        }

    except Exception as e:
        print(f"Ошибка при загрузке курсов: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

@router.get("/api/course/{course_id}")
async def get_course(course_id: int, request: Request):
    user = get_current_user(request)
    conn = get_db_connection()
    try:
        cursor = conn.cursor()

        cursor.execute("SELECT * FROM courses WHERE id = %s", (course_id,))
        course = cursor.fetchone()
        if not course:
            return JSONResponse({"error": "Курс не найден"}, status_code=404)

        cursor.execute("SELECT * FROM topics WHERE course_id = %s ORDER BY position", (course_id,))
        topics = cursor.fetchall()

        topics_data = []
        for topic in topics:
            cursor.execute("SELECT * FROM lessons WHERE topic_id = %s ORDER BY position", (topic["id"],))
            lessons = cursor.fetchall()

            lessons_data = []
            for lesson in lessons:
                cursor.execute("""
                    SELECT lp.*, t.title as task_title
                    FROM lesson_pages lp
                    LEFT JOIN tasks t ON lp.task_id = t.id
                    WHERE lp.lesson_id = %s
                    ORDER BY position
                """, (lesson["id"],))
                pages = cursor.fetchall()

                pages_with_status = []
                username = user["username"] if user and isinstance(user, dict) and "username" in user else None
                for page in pages:
                    progress = None
                    if username:
                        cursor.execute(
                            "SELECT is_completed FROM user_progress WHERE username = %s AND page_id = %s",
                            (username, page["id"])
                        )
                        progress = cursor.fetchone()

                    pages_with_status.append({
                        "id": page["id"],
                        "type": page["page_type"],
                        "title": page["title"] or f"Страница {page['id']}",
                        "content": page["content"],
                        "task_id": page["task_id"],
                        "task_title": page["task_title"],
                        "completed": bool(progress["is_completed"]) if progress else False
                    })

                lessons_data.append({
                    "id": lesson["id"],
                    "title": lesson["title"],
                    "pages": pages_with_status
                })

            topics_data.append({
                "id": topic["id"],
                "title": topic["title"],
                "lessons": lessons_data
            })

        return {
            "course": {
                "id": course["id"],
                "title": course["title"],
                "description": course["description"]
            },
            "topics": topics_data
        }
    except Exception as e:
        print(f"Ошибка получения курса: {e}")
        return JSONResponse({"error": "Ошибка сервера"}, status_code=500)
    finally:
        conn.close()

