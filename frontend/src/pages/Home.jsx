// src/pages/Home.jsx
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Home() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await fetch('/api/profile', { credentials: 'include' });
                if (response.ok) {
                    const data = await response.json();
                    setUser({
                        username: data.user.username,
                        is_admin: Boolean(data.user.is_admin),
                    });
                }
            } catch (err) {
                console.error('Ошибка при загрузке профиля:', err);
            }
        };

        const fetchCourses = async () => {
            try {
                const response = await fetch('/api/courses', { credentials: 'include' });
                if (response.ok) {
                    const data = await response.json();
                    setCourses(data.courses || []);
                } else {
                    console.error('Не удалось загрузить курсы:', response.status);
                }
            } catch (err) {
                console.error('Ошибка при загрузке курсов:', err);
            }
        };

        Promise.all([fetchProfile(), fetchCourses()])
            .catch((err) => console.error('Ошибка при загрузке данных:', err))
            .finally(() => setLoading(false));
    }, [navigate]);

    if (loading) {
        return (
            <div className="container">
                <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
                    <div style={{ fontSize: '2rem' }}>🌀</div>
                    <p>Загрузка курсов...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <header style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                <h1>🎓 Добро пожаловать, {user ? user.username : 'Гость'}!</h1>
                <p style={{ color: '#4a5568', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
                    Выберите курс, чтобы начать обучение шаг за шагом. Каждый курс — это путь от основ к сложным задачам.
                </p>
            </header>

            {/* Список курсов */}
            <section className="course-list">
                {courses.length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#718096', fontStyle: 'italic', padding: '2rem' }}>
                        <p>Пока нет курсов.</p>
                        <p>Администратор может создать их в панели управления.</p>
                    </div>
                ) : (
                    courses.map((course) => (
                        <Link to={`/course/${course.id}`} key={course.id} className="course-item" style={{ textDecoration: 'none' }}>
                            <div className="course-item-header">
                                <h3>{course.title}</h3>
                                <p>{course.description || 'Описание отсутствует.'}</p>
                            </div>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '1rem 1.5rem',
                                backgroundColor: '#f8fafc',
                                borderTop: '1px solid #e2e8f0',
                                fontSize: '0.95rem',
                                color: '#4a5568',
                            }}>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <span>📚 Уроки: {course.total_lessons || 0} </span>
                                    <span>🗂️ Темы: {course.total_topics || 0} </span>
                                    <span>📄 Страницы: {course.total_pages || 0}</span>
                                </div>
                                <span style={{ color: '#3182ce', fontWeight: 500 }}>Перейти →</span>
                            </div>
                        </Link>
                    ))
                )}
            </section>


        </div>
    );
}