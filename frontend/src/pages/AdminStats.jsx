// src/pages/AdminStats.jsx
import { useState, useEffect } from 'react';

export default function AdminStats() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/admin/stats', {
          credentials: 'include',
        });

        if (response.status === 401) {
          setError('Нет доступа к статистике');
          return;
        }

        if (!response.ok) {
          setError('Ошибка загрузки статистики');
          return;
        }

        const data = await response.json();
        setStats(data);
      } catch (err) {
        setError('Ошибка соединения');
        console.error('Ошибка:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Загрузка статистики...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '2rem', color: '#e53e3e' }}>
          <p>❌ {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <h1>📊 Статистика платформы</h1>

        {/* Общая статистика */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          <StatCard
            title="👥 Пользователи"
            value={stats?.summary?.total_users}
            subtitle={`${stats?.summary?.admin_users} админов, ${stats?.summary?.regular_users} пользователей`}
            color="#3182ce"
          />

          <StatCard
            title="📚 Курсы"
            value={stats?.summary?.total_courses}
            subtitle={`${stats?.summary?.total_topics} тем, ${stats?.summary?.total_lessons} уроков`}
            color="#38a169"
          />

          <StatCard
            title="📝 Контент"
            value={stats?.summary?.total_pages}
            subtitle={`${stats?.summary?.total_tasks} задач, ${stats?.summary?.total_quizzes} тестов`}
            color="#d69e2e"
          />

          <StatCard
            title="✅ Прогресс"
            value={`${stats?.summary?.completion_rate}%`}
            subtitle={`${stats?.summary?.completed_tasks} выполнено, ${stats?.summary?.active_users} активных`}
            color="#805ad5"
          />
        </div>

        {/* Статистика пользователей */}
        <h2>📋 Статистика пользователей</h2>

        {stats?.users_stats?.length > 0 ? (
          <div style={{ overflowX: 'auto', marginTop: '1.5rem' }}>
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Пользователь</th>
                  <th>Дата регистрации</th>
                  <th>Завершено страниц</th>
                  <th>Попыток задач</th>
                  <th>Успешных задач</th>
                  <th>Пройдено тестов</th>
                  <th>Прогресс</th>
                </tr>
              </thead>
              <tbody>
                {stats.users_stats.map((user) => (
                  <tr key={user.id}>
                    <td><strong>{user.username}</strong></td>
                    <td>{new Date(user.registration_date).toLocaleDateString('ru-RU')}</td>
                    <td>{user.completed_pages}</td>
                    <td>{user.total_attempts}</td>
                    <td>{user.successful_tasks}</td>
                    <td>{user.passed_quizzes}</td>
                    <td>
                      <div style={{
                        background: '#e2e8f0',
                        borderRadius: '10px',
                        height: '8px',
                        width: '100px'
                      }}>
                        <div style={{
                          background: '#3182ce',
                          height: '100%',
                          borderRadius: '10px',
                          width: `${user.progress_percentage}%`
                        }}></div>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: '#4a5568' }}>
                        {user.progress_percentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#718096' }}>
            <p>Нет данных о пользователях</p>
          </div>
        )}

        {/* Статистика курсов */}
        <h2 style={{ marginTop: '2rem' }}>🎓 Статистика курсов</h2>

        {stats?.courses_stats?.length > 0 ? (
          <div style={{ overflowX: 'auto', marginTop: '1.5rem' }}>
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Курс</th>
                  <th>Темы</th>
                  <th>Уроки</th>
                  <th>Страницы</th>
                  <th>Активных пользователей</th>
                  <th>Охват</th>
                </tr>
              </thead>
              <tbody>
                {stats.courses_stats.map((course) => (
                  <tr key={course.id}>
                    <td><strong>{course.title}</strong></td>
                    <td>{course.topics_count}</td>
                    <td>{course.lessons_count}</td>
                    <td>{course.pages_count}</td>
                    <td>{course.active_users}</td>
                    <td>
                      <div style={{
                        background: '#e2e8f0',
                        borderRadius: '10px',
                        height: '8px',
                        width: '100px'
                      }}>
                        <div style={{
                          background: '#38a169',
                          height: '100%',
                          borderRadius: '10px',
                          width: `${course.completion_rate}%`
                        }}></div>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: '#4a5568' }}>
                        {course.completion_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#718096' }}>
            <p>Нет данных о курсах</p>
          </div>
        )}

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <button
            onClick={() => window.location.reload()}
            className="btn"
            style={{ marginRight: '1rem' }}
          >
            🔄 Обновить
          </button>
          <button
            onClick={() => window.history.back()}
            className="btn btn-outline"
          >
            ← Назад
          </button>
        </div>
      </div>
    </div>
  );
}

// Компонент карточки статистики
function StatCard({ title, value, subtitle, color }) {
  return (
    <div style={{
      backgroundColor: `${color}15`,
      padding: '1.5rem',
      borderRadius: '12px',
      textAlign: 'center',
      border: `2px solid ${color}30`
    }}>
      <h3 style={{ color, margin: '0 0 0.5rem 0', fontSize: '1.1rem' }}>{title}</h3>
      <p style={{ fontSize: '2rem', fontWeight: 'bold', color, margin: '0 0 0.5rem 0' }}>
        {value}
      </p>
      <p style={{ fontSize: '0.9rem', color: '#4a5568', margin: 0 }}>
        {subtitle}
      </p>
    </div>
  );
}