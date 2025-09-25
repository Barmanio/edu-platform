// src/components/CreateTopicForm.jsx

import React, { useState } from 'react';

const CreateTopicForm = ({ courseId, onTopicCreated }) => {
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('course_id', courseId);
      formData.append('title', title.trim());

      const response = await fetch('/api/admin/add-topic', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (response.ok) {
        setTitle('');
        onTopicCreated(); // ✅ Вызываем колбэк после успешного добавления
      } else {
        console.error('Ошибка при добавлении темы');
      }
    } catch (err) {
      console.error('Ошибка сети:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <div className="form-group">
        <label>Название темы</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Например: Основы Python"
          required
          disabled={loading}
        />
      </div>
      <button
        type="submit"
        className="btn"
        disabled={loading}
      >
        {loading ? 'Добавление...' : 'Добавить тему'}
      </button>
    </form>
  );
};

export default CreateTopicForm;