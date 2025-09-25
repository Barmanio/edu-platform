// src/pages/Task.jsx
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';

export default function Task() {
  const navigate = useNavigate();
  const { taskId } = useParams();
  const [task, setTask] = useState(null);
  const [code, setCode] = useState('');
  const [results, setResults] = useState([]);
  const [passed, setPassed] = useState(0);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [testExample, setTestExample] = useState(null);

  const storageKey = `task-draft-${taskId}`;

  // Загрузка задачи и профиля
  useEffect(() => {
    const fetchTask = async () => {
      try {
        const response = await fetch(`/api/task/${taskId}`, { credentials: 'include' });
        if (!response.ok) {
          if (response.status === 401) {
            navigate('/login');
            return;
          }
          throw new Error('Задача не найдена');
        }
        const data = await response.json();
        setTask(data.task);
        setCode(localStorage.getItem(storageKey) || data.code || '');

        // Берем первый тест из базы данных в качестве примера
        if (data.examples && data.examples.length > 0) {
          setTestExample(data.examples[0]);
        }
      } catch (err) {
        setError('Не удалось загрузить задачу.');
      }
    };

    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/profile', { credentials: 'include' });
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        }
      } catch (err) {
        console.warn('Не удалось загрузить профиль');
      }
    };

    fetchTask();
    fetchProfile();
  }, [taskId, navigate, storageKey]);

  // Сохранение черновика
  useEffect(() => {
    if (code !== '') {
      try {
        localStorage.setItem(storageKey, code);
      } catch (e) {
        console.warn('⚠️ Не удалось сохранить черновик', e);
      }
    }
  }, [code, storageKey]);

  // Отправка решения
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('task_id', taskId);
      formData.append('code', code);

      const response = await fetch('/api/check-solution', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      const data = await response.json();

      if (data.results) {
        setResults(data.results);
        setPassed(data.passed);
        setTotal(data.total);
        if (data.status === 'passed') {
          try {
            localStorage.removeItem(storageKey);
          } catch (e) {
            console.warn('⚠️ Не удалось удалить черновик', e);
          }
        }
      } else if (data.error) {
        setError(data.error);
      }
    } catch (err) {
      setError('Ошибка при проверке решения.');
    } finally {
      setLoading(false);
    }
  };

  // Удаление задачи
  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      const response = await fetch('/api/admin/delete-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_id: task.id }),
        credentials: 'include',
      });

      const data = await response.json();
      if (response.ok) {
        alert('Задача удалена');
        navigate('/');
      } else {
        alert(data.error || 'Не удалось удалить задачу');
      }
    } catch (err) {
      alert('Ошибка при удалении задачи');
    } finally {
      setDeleteLoading(false);
      setShowConfirm(false);
    }
  };

  const handleDeleteClick = () => setShowConfirm(true);
  const handleConfirm = () => handleDelete();
  const handleCancel = () => setShowConfirm(false);

  if (!task) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h1 style={{ margin: 0, color: '#2b6cb0' }}>{task.title}</h1>
        </header>

        {/* Админ-панель */}
        {user && user.is_admin && (
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <Link to={`/edit-task/${task.id}`} className="btn">
              ✏️ Редактировать
            </Link>
            <button
              onClick={handleDeleteClick}
              className="btn"
              style={{ backgroundColor: '#e53e3e', color: 'white' }}
              disabled={deleteLoading}
            >
              {deleteLoading ? '⏳ Удаление...' : '🗑️ Удалить'}
            </button>
          </div>
        )}

        <h2 style={{ color: '#2d3748', marginBottom: '1rem' }}>Описание задачи</h2>
        <p style={{ color: '#4a5568', lineHeight: '1.6' }}>{task.description}</p>

        {/* Примеры */}
        {task.examples && task.examples.length > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <h3 style={{ color: '#2d3748', marginBottom: '1rem' }}>Примеры</h3>
            {task.examples.map((example, index) => (
              <div
                key={index}
                style={{
                  backgroundColor: '#f7fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1rem',
                }}
              >
                <p style={{ margin: '0 0 0.75rem 0', fontWeight: '500', color: '#2d3748' }}>
                  <strong>Пример {index + 1}:</strong>
                </p>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#4a5568' }}>Ввод:</strong>
                    <pre
                      style={{
                        backgroundColor: '#f1f5f9',
                        padding: '0.75rem',
                        borderRadius: '6px',
                        margin: 0,
                        fontSize: '0.95rem',
                        border: '1px solid #cbd5e0',
                      }}
                    >
                      {example.input}
                    </pre>
                  </div>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#4a5568' }}>Вывод:</strong>
                    <pre
                      style={{
                        backgroundColor: '#f1f5f9',
                        padding: '0.75rem',
                        borderRadius: '6px',
                        margin: 0,
                        fontSize: '0.95rem',
                        border: '1px solid #cbd5e0',
                      }}
                    >
                      {example.output}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Пример теста из базы данных */}
        {testExample && (
          <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: '#f0f9ff', border: '1px solid #7dd3fc', borderRadius: '8px' }}>
            <h3 style={{ color: '#0369a1', marginBottom: '1rem' }}>Пример теста:</h3>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#0369a1' }}>Ввод:</strong>
                <pre
                  style={{
                    backgroundColor: '#e0f2fe',
                    padding: '0.75rem',
                    borderRadius: '6px',
                    margin: 0,
                    fontSize: '0.95rem',
                    border: '1px solid #7dd3fc',
                  }}
                >
                  {testExample.input}
                </pre>
              </div>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#0369a1' }}>Вывод:</strong>
                <pre
                  style={{
                    backgroundColor: '#e0f2fe',
                    padding: '0.75rem',
                    borderRadius: '6px',
                    margin: 0,
                    fontSize: '0.95rem',
                    border: '1px solid #7dd3fc',
                  }}
                >
                  {testExample.expected}
                </pre>
              </div>
            </div>

          </div>
        )}

        {error && (
          <div
            style={{
              backgroundColor: '#fff5f5',
              color: '#c53030',
              padding: '0.75rem',
              borderRadius: '8px',
              border: '1px solid #feb2b2',
              marginBottom: '1rem',
              textAlign: 'center',
              fontSize: '0.95rem',
            }}
          >
            ❌ {error}
          </div>
        )}

        {/* Форма решения */}
        <form onSubmit={handleSubmit} style={{ marginTop: '1.5rem' }}>
          <textarea
            id="code-input"
            name="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={`Напишите ваше решение на Python. Например:\na, b = map(int, input().split())\nprint(a + b)`}
            disabled={loading}
            style={{
              width: '100%',
              minHeight: '150px',
              padding: '1rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e0',
              fontFamily: 'monospace',
              fontSize: '1rem',
              marginBottom: '1rem',
              resize: 'vertical',
            }}
          />
          <button
            type="submit"
            disabled={loading}
            className="btn"
            style={{
              width: '100%',
              padding: '0.75rem',
              fontSize: '1rem',
              fontWeight: '600',
            }}
          >
            {loading ? 'Проверка...' : 'Проверить решение'}
          </button>
        </form>

        {/* Результаты */}
        {results.length > 0 && (
          <div style={{ marginTop: '2rem' }}>
            <h2 style={{ color: '#2d3748', marginBottom: '1rem' }}>
              Результаты тестов: {passed} из {total} пройдено
            </h2>
            {results.map((r, i) => (
              <div
                key={i}
                style={{
                  backgroundColor: r.passed ? '#f0fff4' : '#fff5f5',
                  border: `1px solid ${r.passed ? '#9ae6b4' : '#feb2b2'}`,
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1rem',
                }}
              >
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.95rem' }}>
                  <div style={{ flex: 1, minWidth: '180px' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#4a5568' }}>Ввод:</strong>
                    <pre
                      style={{
                        backgroundColor: '#f1f5f9',
                        padding: '0.5rem',
                        borderRadius: '6px',
                        margin: 0,
                        fontSize: '0.9rem',
                        border: '1px solid #cbd5e0',
                      }}
                    >
                      {r.input}
                    </pre>
                  </div>
                  <div style={{ flex: 1, minWidth: '180px' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#4a5568' }}>Ожидаемый:</strong>
                    <pre
                      style={{
                        backgroundColor: '#f1f5f9',
                        padding: '0.5rem',
                        borderRadius: '6px',
                        margin: 0,
                        fontSize: '0.9rem',
                        border: '1px solid #cbd5e0',
                      }}
                    >
                      {r.expected}
                    </pre>
                  </div>
                  <div style={{ flex: 1, minWidth: '180px' }}>
                    <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#4a5568' }}>Ваш вывод:</strong>
                    <pre
                      style={{
                        backgroundColor: '#f1f5f9',
                        padding: '0.5rem',
                        borderRadius: '6px',
                        margin: 0,
                        fontSize: '0.9rem',
                        border: '1px solid #cbd5e0',
                        color: r.passed ? '#2f855a' : '#c53030',
                      }}
                    >
                      {r.output}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
            {passed === total ? (
              <div
                style={{
                  backgroundColor: '#f0fff4',
                  color: '#2f855a',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #9ae6b4',
                  textAlign: 'center',
                  fontWeight: '500',
                  marginTop: '1rem',
                }}
              >
                ✅ Поздравляем! Все тесты пройдены!
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: '#fff5f5',
                  color: '#c53030',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #feb2b2',
                  textAlign: 'center',
                  fontWeight: '500',
                  marginTop: '1rem',
                }}
              >
                ❌ Не все тесты пройдены. Попробуйте ещё раз!
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <Link
            to="/"
            style={{
              color: '#3182ce',
              textDecoration: 'none',
              fontWeight: '500',
            }}
            onMouseOver={(e) => (e.target.style.textDecoration = 'underline')}
            onMouseOut={(e) => (e.target.style.textDecoration = 'none')}
          >
            ← Вернуться на главную
          </Link>
        </div>

        {/* Модальное окно подтверждения удаления */}
        {showConfirm && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundColor: 'rgba(0,0,0,0.5)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 1000,
            }}
          >
            <div
              style={{
                background: 'white',
                padding: '24px',
                borderRadius: '8px',
                maxWidth: '400px',
                textAlign: 'center',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              }}
            >
              <h3 style={{ margin: '0 0 1rem 0', color: '#2d3748' }}>Подтверждение удаления</h3>
              <p style={{ color: '#4a5568', marginBottom: '1.5rem' }}>
                Вы уверены, что хотите удалить эту задачу? Все тесты будут потеряны.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                <button
                  onClick={handleConfirm}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#d32f2f',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    fontWeight: '500',
                    cursor: 'pointer',
                  }}
                >
                  Да, удалить
                </button>
                <button
                  onClick={handleCancel}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#cbd5e0',
                    color: '#2d3748',
                    border: 'none',
                    borderRadius: '4px',
                    fontWeight: '500',
                    cursor: 'pointer',
                  }}
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}