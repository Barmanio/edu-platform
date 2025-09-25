// src/pages/Profile.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Profile() {
  const [stats, setStats] = useState({ solved_tasks: 0, attempts: 0 });
  const [tasks, setTasks] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('tasks'); // 'tasks' или 'courses'

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/profile', {
          credentials: 'include',
        });
        if (response.status === 401) {
          window.location.href = '/login';
          return;
        }
        if (!response.ok) {
          throw new Error('Ошибка сервера');
        }

        const data = await response.json();

        setStats(data.stats || { solved_tasks: 0, attempts: 0 });
        setTasks(Array.isArray(data.tasks) ? data.tasks : []);
        setCourses(Array.isArray(data.courses) ? data.courses : []);
      } catch (err) {
        console.error('Ошибка загрузки профиля:', err);
        setError('Не удалось загрузить данные профиля');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Загрузка профиля...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="card">
          <div
            style={{
              backgroundColor: '#fff5f5',
              color: '#c53030',
              padding: '1rem',
              borderRadius: '8px',
              border: '1px solid #feb2b2',
              textAlign: 'center',
            }}
          >
            ❌ {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <h1>👤 Профиль пользователя</h1>

        {/* Статистика */}
        <h2>📊 Общая статистика</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.2rem',
            marginBottom: '2rem',
          }}
        >
          <div
            className="card"
            style={{
              textAlign: 'center',
              padding: '1.5rem 1rem',
              backgroundColor: '#ebf8ff',
              border: '1px solid #63b3ed',
            }}
          >
            <div style={{ fontSize: '1.8rem', fontWeight: '600', color: '#2b6cb0' }}>
              {stats.solved_tasks}
            </div>
            <div style={{ color: '#4a5568', fontSize: '0.95rem' }}>Решено задач</div>
          </div>

          <div
            className="card"
            style={{
              textAlign: 'center',
              padding: '1.5rem 1rem',
              backgroundColor: '#f0fff4',
              border: '1px solid #9ae6b4',
            }}
          >
            <div style={{ fontSize: '1.8rem', fontWeight: '600', color: '#2f855a' }}>
              {stats.attempts}
            </div>
            <div style={{ color: '#4a5568', fontSize: '0.95rem' }}>Всего попыток</div>
          </div>

          <div
            className="card"
            style={{
              textAlign: 'center',
              padding: '1.5rem 1rem',
              backgroundColor: '#faf5ff',
              border: '1px solid #d6bcfa',
            }}
          >
            <div style={{ fontSize: '1.8rem', fontWeight: '600', color: '#805ad5' }}>
              {courses.length}
            </div>
            <div style={{ color: '#4a5568', fontSize: '0.95rem' }}>Активных курсов</div>
          </div>
        </div>

        {/* Табы для переключения между задачами и курсами */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', borderBottom: '2px solid #e2e8f0' }}>
            <button
              onClick={() => setActiveTab('tasks')}
              style={{
                padding: '0.75rem 1.5rem',
                border: 'none',
                background: 'none',
                color: activeTab === 'tasks' ? '#3182ce' : '#718096',
                fontWeight: activeTab === 'tasks' ? '600' : '400',
                borderBottom: activeTab === 'tasks' ? '2px solid #3182ce' : 'none',
                cursor: 'pointer',
                marginRight: '1rem',
              }}
            >
              📋 История решений
            </button>
            <button
              onClick={() => setActiveTab('courses')}
              style={{
                padding: '0.75rem 1.5rem',
                border: 'none',
                background: 'none',
                color: activeTab === 'courses' ? '#3182ce' : '#718096',
                fontWeight: activeTab === 'courses' ? '600' : '400',
                borderBottom: activeTab === 'courses' ? '2px solid #3182ce' : 'none',
                cursor: 'pointer',
              }}
            >
              🎓 Прогресс по курсам
            </button>
          </div>
        </div>

        {/* Контент табов */}
        {activeTab === 'tasks' ? (
          <>
            <h2>📋 История решений</h2>
            {tasks.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '1.5rem',
                  backgroundColor: '#f8fafc',
                  border: '1px dashed #cbd5e0',
                  borderRadius: '8px',
                  color: '#718096',
                  fontSize: '0.95rem',
                  fontStyle: 'italic',
                }}
              >
                Пока нет решённых задач. Начните с первой задачи на главной странице!
              </div>
            ) : (
              <ul className="course-list">
                {tasks.map((task) => {
                  const progress = task.total_tests > 0 ? (task.passed_tests / task.total_tests) * 100 : 0;

                  let itemClass = 'page-item';
                  if (task.status === 'passed') itemClass += ' completed';

                  return (
                    <li key={task.task_id} className={itemClass}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ flex: 1 }}>
                          <Link to={`/task/${task.task_id}`} style={{ fontWeight: '600', color: '#2c5282', textDecoration: 'none' }}>
                            {task.title}
                          </Link>
                          <div style={{ fontSize: '0.9rem', color: '#718096', marginTop: '0.25rem' }}>
                            Статус: <strong>{task.status === 'passed' ? 'Решено' : task.status === 'failed' ? 'Ошибка' : 'В процессе'}</strong>
                          </div>
                        </div>

                        <div style={{ flex: '0 0 180px', fontSize: '0.9rem', color: '#4a5568' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                            <span>{task.passed_tests} / {task.total_tests}</span>
                          </div>
                          <div
                            style={{
                              width: '100%',
                              height: '6px',
                              backgroundColor: '#e2e8f0',
                              borderRadius: '3px',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${progress}%`,
                                height: '100%',
                                backgroundColor: progress === 100 ? '#48bb78' : progress > 0 ? '#63b3ed' : '#cbd5e0',
                                transition: 'width 0.3s ease',
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : (
          <>
            <h2>🎓 Прогресс по курсам</h2>
            {courses.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '1.5rem',
                  backgroundColor: '#f8fafc',
                  border: '1px dashed #cbd5e0',
                  borderRadius: '8px',
                  color: '#718096',
                  fontSize: '0.95rem',
                  fontStyle: 'italic',
                }}
              >
                Вы еще не начали проходить курсы. Выберите курс на главной странице!
              </div>
            ) : (
              <ul className="course-list">
                {courses.map((course) => (
                  <li key={course.id} className="course-item">
                    <div style={{ padding: '1.5rem' }}>
                      <h3 style={{ margin: '0 0 1rem 0', color: '#2b6cb0' }}>
                        {course.title}
                      </h3>

                      <div style={{ marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <span style={{ fontSize: '0.9rem', color: '#4a5568' }}>
                            Пройдено: {course.completed_pages} из {course.total_pages} страниц
                          </span>
                          <span style={{ fontSize: '0.9rem', fontWeight: '600', color: '#3182ce' }}>
                            {course.completion_percentage}%
                          </span>
                        </div>
                        <div
                          style={{
                            width: '100%',
                            height: '8px',
                            backgroundColor: '#e2e8f0',
                            borderRadius: '4px',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${course.completion_percentage}%`,
                              height: '100%',
                              backgroundColor: course.completion_percentage === 100 ? '#38a169' : '#3182ce',
                              transition: 'width 0.3s ease',
                            }}
                          ></div>
                        </div>
                      </div>

                      <Link
                        to={`/course/${course.id}`}
                        className="btn btn-outline"
                        style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}
                      >
                        Продолжить обучение →
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {/* Кнопка назад */}
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <Link to="/" className="btn btn-outline">
            ← Вернуться на главную
          </Link>
        </div>
      </div>
    </div>
  );
}