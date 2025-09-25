// src/pages/ManageTasks.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function ManageTasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await fetch('/api/tasks', {
          credentials: 'include',
        });

        if (response.status === 401) {
          navigate('/login');
          return;
        }

        if (!response.ok) {
          throw new Error('Не удалось загрузить задачи');
        }

        const data = await response.json();
        const tasksArray = Array.isArray(data) ? data : data.tasks || [];
        setTasks(Array.isArray(tasksArray) ? tasksArray : []);
      } catch (err) {
        console.error('Ошибка при загрузке задач:', err);
        setTasks([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [navigate]);

  if (loading) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Загрузка задач...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <h1>📋 Управление задачами</h1>
          <Link to="/add-task" className="btn">
            ➕ Добавить новую задачу
          </Link>
        </div>

        {tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p style={{ color: '#718096', fontStyle: 'italic', fontSize: '1.1rem' }}>
              Пока нет задач. Добавьте первую!
            </p>
          </div>
        ) : (
          <div className="course-list">
            {tasks.map((task) => (
              <div key={task.id} className="course-item">
                <div className="course-item-header">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '1.5rem',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <Link to={`/task/${task.id}`} style={{ textDecoration: 'none' }}>
                        <h3 style={{ margin: '0 0 0.75rem 0', color: '#2c5282' }}>
                          {task.title}
                        </h3>
                      </Link>
                      <p style={{
                        color: '#4a5568',
                        fontSize: '0.95rem',
                        lineHeight: '1.6',
                        margin: 0
                      }}>
                        {task.description ? `${task.description.substring(0, 120)}...` : 'Нет описания'}
                      </p>
                    </div>
                    <div style={{
                      flexShrink: 0,
                      display: 'flex',
                      gap: '0.5rem'
                    }}>
                      <Link
                        to={`/edit-task/${task.id}`}
                        className="btn btn-outline btn-sm"
                        style={{
                          fontSize: '0.9rem',
                          padding: '0.5rem 0.8rem'
                        }}
                      >
                        ✏️ Редактировать
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{
          marginTop: '2rem',
          textAlign: 'center',
          paddingTop: '1.5rem',
          borderTop: '1px solid #e2e8f0'
        }}>
          <Link to="/" className="btn btn-outline">
            ← Назад на главную
          </Link>
        </div>
      </div>
    </div>
  );
}