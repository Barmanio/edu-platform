// src/components/CreateCourseForm.jsx
import { useState } from 'react';

export default function CreateCourseForm({ onSuccess }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);

    try {
      const response = await fetch('/api/admin/create-course', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      const data = await response.json();

      if (data.success) {
        onSuccess(data.course_id);
      } else {
        setError(data.error || 'Не удалось создать курс');
      }
    } catch (err) {
      setError('Ошибка сети');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="create-course-form">
      <h2>➕ Создать курс</h2>
      {error && <div className="alert alert-error">❌ {error}</div>}

      <div className="form-group">
        <label>Название курса</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      <div className="form-group">
        <label>Описание</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Чему научатся ученики?"
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-submit" disabled={loading}>
          {loading ? 'Создание...' : '🚀 Создать курс'}
        </button>
      </div>
    </form>
  );
}
