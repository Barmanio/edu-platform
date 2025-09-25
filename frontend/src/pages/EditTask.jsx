// src/pages/EditTask.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function EditTask() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tests, setTests] = useState([{ input: '', expected_output: '' }]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Загрузка задачи при редактировании
  useEffect(() => {
    const fetchTask = async () => {
      if (!id) {
        setLoadingData(false);
        return;
      }

      try {
        const response = await fetch(`/api/task/${id}/edit`, {
          credentials: 'include'
        });

        if (response.status === 401) {
          navigate('/login');
          return;
        }

        if (response.status === 403) {
          setError('Доступ запрещён. Требуются права администратора.');
          setLoadingData(false);
          return;
        }

        if (!response.ok) {
          throw new Error('Задача не найдена');
        }

        const data = await response.json();

        setTitle(data.task.title || '');
        setDescription(data.task.description || '');

        if (data.tests && data.tests.length > 0) {
          const loadedTests = data.tests.map(test => ({
            input: test.input || '',
            expected_output: test.expected_output || ''
          }));
          setTests(loadedTests);
        }

      } catch (err) {
        setError(err.message || 'Ошибка при загрузке задачи');
      } finally {
        setLoadingData(false);
      }
    };

    fetchTask();
  }, [id, navigate]);

  const addTest = () => {
    setTests([...tests, { input: '', expected_output: '' }]);
  };

  const updateTest = (index, field, value) => {
    const newTests = [...tests];
    newTests[index] = { ...newTests[index], [field]: value };
    setTests(newTests);
  };

  const removeTest = (index) => {
    if (tests.length === 1) {
      setError('Нельзя удалить последний тест. Должен быть хотя бы один.');
      return;
    }
    setTests(tests.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    // Валидация
    if (!title.trim() || !description.trim()) {
      setError('Заполните название и описание задачи');
      setLoading(false);
      return;
    }

    if (tests.some(test => !test.expected_output.trim())) {
      setError('Все тесты должны иметь ожидаемый вывод');
      setLoading(false);
      return;
    }

    try {
      // Создаем FormData для отправки
      const formData = new FormData();
      formData.append('task_id', id);
      formData.append('title', title);
      formData.append('description', description);

      // Добавляем тесты с правильными именами полей
      tests.forEach((test, index) => {
        formData.append(`input_data_${index}`, test.input);
        formData.append(`expected_output_${index}`, test.expected_output);
      });

      const response = await fetch('/api/update-task', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Ошибка при обновлении задачи');
      }

      setSuccess(result.success || 'Задача успешно обновлена!');
      setTimeout(() => navigate('/manage-tasks'), 1500);

    } catch (err) {
      setError(err.message || 'Ошибка при сохранении задачи');
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '2rem 0' }}>
        <p>Загрузка задачи...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <h1 style={{ marginBottom: '1.5rem', color: '#2b6cb0' }}>
          {id ? '✏️ Редактировать задачу' : '➕ Создать задачу'}
        </h1>

        {error && (
          <div
            style={{
              backgroundColor: '#fff5f5',
              color: '#c53030',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              border: '1px solid #feb2b2',
              marginBottom: '1rem',
            }}
          >
            ❌ {error}
          </div>
        )}

        {success && (
          <div
            style={{
              backgroundColor: '#f0fff4',
              color: '#2f855a',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              border: '1px solid #9ae6b4',
              marginBottom: '1rem',
            }}
          >
            ✅ {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.5rem' }}>
            <label
              htmlFor="title"
              style={{
                display: 'block',
                fontWeight: '600',
                color: '#2d3748',
                marginBottom: '0.5rem',
                fontSize: '1rem',
              }}
            >
              Название задачи
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={loading}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                fontSize: '1rem',
                opacity: loading ? 0.7 : 1
              }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label
              htmlFor="description"
              style={{
                display: 'block',
                fontWeight: '600',
                color: '#2d3748',
                marginBottom: '0.5rem',
                fontSize: '1rem',
              }}
            >
              Описание
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              placeholder="Опишите, что должен сделать ученик..."
              rows="4"
              disabled={loading}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                fontSize: '1rem',
                lineHeight: '1.5',
                opacity: loading ? 0.7 : 1
              }}
            />
          </div>

          <h2 style={{ color: '#2d3748', marginBottom: '1rem' }}>🧪 Тесты</h2>
          <p style={{ color: '#64748b', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            Ввод - необязателен. Ожидаемый вывод - обязателен.
          </p>

          {tests.map((test, index) => (
            <div
              key={index}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.25rem',
                marginBottom: '1rem',
                backgroundColor: '#f9fafb',
              }}
            >
              <div style={{ marginBottom: '1rem' }}>
                <label
                  htmlFor={`input-${index}`}
                  style={{
                    display: 'block',
                    fontWeight: '600',
                    color: '#2d3748',
                    marginBottom: '0.5rem',
                  }}
                >
                  Ввод {index + 1} <span style={{ color: '#64748b', fontWeight: 'normal' }}>(необязательно)</span>
                </label>
                <textarea
                  id={`input-${index}`}
                  value={test.input}
                  onChange={(e) => updateTest(index, 'input', e.target.value)}
                  placeholder="Пример входных данных (если нужны)"
                  rows="2"
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e0',
                    fontSize: '1rem',
                    opacity: loading ? 0.7 : 1
                  }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label
                  htmlFor={`expected-${index}`}
                  style={{
                    display: 'block',
                    fontWeight: '600',
                    color: '#2d3748',
                    marginBottom: '0.5rem',
                  }}
                >
                  Ожидаемый вывод {index + 1} <span style={{ color: '#e53e3e' }}>*</span>
                </label>
                <textarea
                  id={`expected-${index}`}
                  value={test.expected_output}
                  onChange={(e) => updateTest(index, 'expected_output', e.target.value)}
                  required
                  placeholder="Например: 8"
                  rows="2"
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e0',
                    fontSize: '1rem',
                    opacity: loading ? 0.7 : 1
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => removeTest(index)}
                disabled={tests.length === 1 || loading}
                className="btn btn-danger"
                style={{
                  opacity: tests.length === 1 ? 0.5 : 1,
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.9rem',
                }}
              >
                🗑️ Удалить тест
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={addTest}
            className="btn"
            disabled={loading}
            style={{ marginBottom: '2rem', fontSize: '0.95rem', opacity: loading ? 0.7 : 1 }}
          >
            ➕ Добавить тест
          </button>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button
              type="submit"
              className="btn"
              disabled={loading}
              style={{
                fontSize: '1rem',
                padding: '0.6rem 1.2rem',
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? '⏳ Сохранение...' : '💾 Сохранить изменения'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/manage-tasks')}
              className="btn btn-outline"
              disabled={loading}
              style={{ fontSize: '1rem', padding: '0.6rem 1.2rem' }}
            >
              ← Назад
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}