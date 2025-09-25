// src/pages/AddTask.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AddTask() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tests, setTests] = useState([{ input: '', expected_output: '' }]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const addTest = () => {
    setTests([...tests, { input: '', expected_output: '' }]);
  };

  const updateTest = (index, field, value) => {
    const newTests = [...tests];
    newTests[index] = { ...newTests[index], [field]: value };
    setTests(newTests);
  };

  const removeTest = (index) => {
    if (tests.length === 1) return;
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
      formData.append('title', title);
      formData.append('description', description);

      // Добавляем тесты с правильными именами полей (input_data_X и expected_output_X)
      tests.forEach((test, index) => {
        formData.append(`input_data_${index}`, test.input);
        formData.append(`expected_output_${index}`, test.expected_output);
      });

      const response = await fetch('/api/add-task', {
        method: 'POST',
        body: formData,
        credentials: 'include' // для отправки cookies с аутентификацией
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Ошибка при добавлении задачи');
      }

      setSuccess(result.message || 'Задача успешно добавлена!');
      setTimeout(() => navigate('/manage-tasks'), 1500);

    } catch (err) {
      setError(err.message || 'Ошибка при добавлении задачи');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h1 style={{ marginBottom: '1.5rem', color: '#2b6cb0' }}>➕ Добавить новую задачу</h1>

        {error && (
          <div
            style={{
              backgroundColor: '#fff5f5',
              color: '#c53030',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              border: '1px solid #feb2b2',
              marginBottom: '1rem',
              fontSize: '0.95rem',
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
              fontSize: '0.95rem',
            }}
          >
            ✅ {success} — перенаправляем...
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Название задачи</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Сумма двух чисел"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Описание</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Опишите, что должен сделать ученик."
              required
              rows="4"
              disabled={loading}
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
              <div className="form-group">
                <label style={{ fontWeight: '600', color: '#2d3748', marginBottom: '0.5rem' }}>
                  Ввод {index + 1} <span style={{ color: '#64748b', fontWeight: 'normal' }}>(необязательно)</span>
                </label>
                <textarea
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
                    fontFamily: 'monospace',
                  }}
                />
              </div>

              <div className="form-group">
                <label style={{ fontWeight: '600', color: '#2d3748', marginBottom: '0.5rem' }}>
                  Ожидаемый вывод {index + 1} <span style={{ color: '#e53e3e' }}>*</span>
                </label>
                <textarea
                  value={test.expected_output}
                  onChange={(e) => updateTest(index, 'expected_output', e.target.value)}
                  placeholder="Ожидаемый результат программы"
                  required
                  rows="2"
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e0',
                    fontSize: '1rem',
                    fontFamily: 'monospace',
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => removeTest(index)}
                className="btn btn-danger"
                disabled={tests.length === 1 || loading}
                style={{
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.9rem',
                  opacity: tests.length === 1 ? 0.5 : 1,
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
            style={{ marginBottom: '2rem', fontSize: '0.95rem' }}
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
              {loading ? '⏳ Отправка...' : '🚀 Добавить задачу'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/manage-tasks')}
              className="btn btn-outline"
              disabled={loading}
              style={{ fontSize: '1rem', padding: '0.6rem 1.2rem' }}
            >
              ← Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}