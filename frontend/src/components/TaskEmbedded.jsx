import { useState, useEffect } from 'react';

export default function TaskEmbedded({ task_id, onComplete }) {
  const [task, setTask] = useState(null);
  const [code, setCode] = useState('');
  const [results, setResults] = useState([]);
  const [passed, setPassed] = useState(0);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [testExample, setTestExample] = useState(null);

  const storageKey = `task-draft-${task_id}`;

  // Загрузка задачи
  useEffect(() => {
    const fetchTask = async () => {
      try {
        const response = await fetch(`/api/task/${task_id}`, {
          credentials: 'include'
        });
        if (!response.ok) {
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

    fetchTask();
  }, [task_id, storageKey]);

  // Сохранение черновика
  useEffect(() => {
    if (code !== '') {
      try {
        localStorage.setItem(storageKey, code);
      } catch (e) {
        console.warn('Не удалось сохранить черновик', e);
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
      formData.append('task_id', task_id);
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

        if (data.passed === data.total && onComplete) {
          onComplete(); // Вызываем колбэк при успешном выполнении
          try {
            localStorage.removeItem(storageKey);
          } catch (e) {
            console.warn('Не удалось удалить черновик', e);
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

  if (!task) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <p>Загрузка задачи...</p>
      </div>
    );
  }

  return (
    <div>
      <p style={{ color: '#4a5568', lineHeight: '1.6', marginBottom: '1.5rem' }}>
        {task.description}
      </p>

      {/* Примеры */}
      {task.examples && task.examples.length > 0 && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ color: '#2d3748', marginBottom: '1rem' }}>Примеры</h4>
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
                  <pre style={{ backgroundColor: '#f1f5f9', padding: '0.75rem', borderRadius: '6px', margin: 0 }}>
                    {example.input}
                  </pre>
                </div>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#4a5568' }}>Вывод:</strong>
                  <pre style={{ backgroundColor: '#f1f5f9', padding: '0.75rem', borderRadius: '6px', margin: 0 }}>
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
        <div style={{
          marginBottom: '1.5rem',
          padding: '1rem',
          backgroundColor: '#f0f9ff',
          border: '1px solid #7dd3fc',
          borderRadius: '8px'
        }}>
          <h4 style={{ color: '#0369a1', marginBottom: '1rem' }}>Пример теста:</h4>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#0369a1' }}>Ввод:</strong>
              <pre style={{
                backgroundColor: '#e0f2fe',
                padding: '0.75rem',
                borderRadius: '6px',
                margin: 0,
                border: '1px solid #7dd3fc'
              }}>
                {testExample.input}
              </pre>
            </div>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#0369a1' }}>Вывод:</strong>
              <pre style={{
                backgroundColor: '#e0f2fe',
                padding: '0.75rem',
                borderRadius: '6px',
                margin: 0,
                border: '1px solid #7dd3fc'
              }}>
                {testExample.expected}
              </pre>
            </div>
          </div>

        </div>
      )}

      {error && (
        <div style={{ backgroundColor: '#fff5f5', color: '#c53030', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem' }}>
          ❌ {error}
        </div>
      )}

      {/* Форма решения */}
      <form onSubmit={handleSubmit}>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Напишите ваше решение на Python"
          disabled={loading}
          style={{
            width: '100%',
            minHeight: '120px',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e0',
            fontFamily: 'monospace',
            fontSize: '0.9rem',
            marginBottom: '1rem',
            resize: 'vertical',
          }}
        />
        <button
          type="submit"
          disabled={loading}
          className="btn"
          style={{ width: '100%', padding: '0.75rem' }}
        >
          {loading ? 'Проверка...' : 'Проверить решение'}
        </button>
      </form>

      {/* Результаты */}
      {results.length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <h4 style={{ color: '#2d3748', marginBottom: '1rem' }}>
            Результаты: {passed} из {total} пройдено
          </h4>
          {results.map((r, i) => (
            <div
              key={i}
              style={{
                backgroundColor: r.passed ? '#f0fff4' : '#fff5f5',
                border: `1px solid ${r.passed ? '#9ae6b4' : '#feb2b2'}`,
                borderRadius: '8px',
                padding: '0.75rem',
                marginBottom: '0.75rem',
                fontSize: '0.9rem',
              }}
            >
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '150px' }}>
                  <strong>Ввод:</strong>
                  <pre style={{ margin: '0.5rem 0 0 0', padding: '0.5rem', backgroundColor: '#f1f5f9', borderRadius: '4px' }}>
                    {r.input}
                  </pre>
                </div>
                <div style={{ flex: 1, minWidth: '150px' }}>
                  <strong>Ожидаемый:</strong>
                  <pre style={{ margin: '0.5rem 0 0 0', padding: '0.5rem', backgroundColor: '#f1f5f9', borderRadius: '4px' }}>
                    {r.expected}
                  </pre>
                </div>
                <div style={{ flex: 1, minWidth: '150px' }}>
                  <strong>Ваш вывод:</strong>
                  <pre style={{
                    margin: '0.5rem 0 0 0',
                    padding: '0.5rem',
                    backgroundColor: '#f1f5f9',
                    borderRadius: '4px',
                    color: r.passed ? '#2f855a' : '#c53030'
                  }}>
                    {r.output}
                  </pre>
                </div>
              </div>
            </div>
          ))}

          {passed === total ? (
            <div style={{ backgroundColor: '#f0fff4', color: '#2f855a', padding: '0.75rem', borderRadius: '8px', marginTop: '1rem' }}>
              ✅ Все тесты пройдены! Задача выполнена.
            </div>
          ) : (
            <div style={{ backgroundColor: '#fff5f5', color: '#c53030', padding: '0.75rem', borderRadius: '8px', marginTop: '1rem' }}>
              ❌ Не все тесты пройдены. Попробуйте ещё раз!
            </div>
          )}
        </div>
      )}
    </div>
  );
}