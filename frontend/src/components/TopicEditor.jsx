import React, { useState } from 'react';
import LessonEditor from './LessonEditor';

const TopicEditor = ({ topic, lessons = [], onUpdate, onDeleteTopic }) => {
  const [lessonTitle, setLessonTitle] = useState('');
  const [topicTitle, setTopicTitle] = useState(topic?.title || '');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deletingTopic, setDeletingTopic] = useState(false);

  console.log("TopicEditor props:", {
    topic: topic?.title,
    lessonsCount: lessons.length,
    lessons: lessons
  });

  if (!topic) {
    return <div>Загрузка темы...</div>;
  }

  // ✅ Добавление урока
  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!lessonTitle.trim()) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('topic_id', topic.id);
      formData.append('title', lessonTitle.trim());

      const response = await fetch('/api/admin/add-lesson', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (response.ok) {
        setLessonTitle('');
        onUpdate(); // Обновляем список
      } else {
        const data = await response.json().catch(() => ({}));
        alert(`Не удалось добавить урок: ${data.error || 'Ошибка сервера'}`);
      }
    } catch (err) {
      alert('Ошибка сети при добавлении урока');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Удаление урока через DELETE /api/admin/lessons/{id}
  const handleDeleteLesson = async (lessonId) => {
    if (!window.confirm('Удалить урок? Все страницы и тесты будут удалены.')) return;

    try {
      const response = await fetch(`/api/admin/lessons/${lessonId}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        onUpdate(); // Обновляем список уроков
      } else {
        const data = await response.json().catch(() => ({}));
        alert(`Не удалось удалить урок: ${data.error || 'Ошибка сервера'}`);
      }
    } catch (err) {
      alert('Ошибка сети при удалении урока');
    }
  };

  // ✏️ Редактирование названия темы
  const handleUpdateTopicTitle = async () => {
    if (!topicTitle.trim() || topicTitle.trim() === topic.title) {
      setIsEditingTitle(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('topic_id', topic.id);
      formData.append('title', topicTitle.trim());

      const response = await fetch('/api/admin/update-topic', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (response.ok) {
        setIsEditingTitle(false);
        onUpdate(); // Обновляем список тем
      } else {
        const data = await response.json().catch(() => ({}));
        alert(`Не удалось обновить тему: ${data.error || 'Ошибка сервера'}`);
        setTopicTitle(topic.title); // Возвращаем старое значение
      }
    } catch (err) {
      alert('Ошибка сети при редактировании темы');
      setTopicTitle(topic.title);
    }
  };

  // 🗑️ Удаление темы
  const handleDeleteTopic = async () => {
    if (!window.confirm(`Удалить тему "${topic.title}"? Все уроки и их содержимое будут удалены`)) return;

    setDeletingTopic(true);
    try {
      const response = await fetch('/api/admin/delete-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic_id: topic.id }),
        credentials: 'include'
      });

      if (response.ok) {
        onDeleteTopic(); // Удаляем из UI
      } else {
        const data = await response.json().catch(() => ({}));
        alert(`Не удалось удалить тему: ${data.error || 'Ошибка сервера'}`);
      }
    } catch (err) {
      alert('Ошибка сети при удалении темы');
    } finally {
      setDeletingTopic(false);
    }
  };

  return (
    <div className="topic-editor" style={{
      border: '1px solid #e2e8f0',
      borderRadius: '12px',
      padding: '1.5rem',
      marginBottom: '1.5rem',
      backgroundColor: '#ffffff'
    }}>
      {/* Заголовок темы с редактированием и удалением */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
          {isEditingTitle ? (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                type="text"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                onBlur={handleUpdateTopicTitle}
                onKeyPress={(e) => e.key === 'Enter' && handleUpdateTopicTitle()}
                autoFocus
                style={{
                  fontSize: '1.25rem',
                  fontWeight: '600',
                  padding: '0.25rem 0.5rem',
                  border: '1px solid #cbd5e0',
                  borderRadius: '4px'
                }}
              />
              <button
                onClick={handleUpdateTopicTitle}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                className="btn btn-success"
              >
                ✅ Сохранить
              </button>
              <button
                onClick={() => {
                  setTopicTitle(topic.title);
                  setIsEditingTitle(false);
                }}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                className="btn btn-secondary"
              >
                ❌ Отмена
              </button>
            </div>
          ) : (
            <>
              <h3 style={{ margin: 0, color: '#2b6cb0' }}>
                {topic.title}
              </h3>
              <div>
                {/* КНОПКА РЕДАКТИРОВАНИЯ ДОБАВЛЕНА */}
                <button
                  onClick={() => setIsEditingTitle(true)}
                  className="btn btn-outline"
                  style={{
                    fontSize: '0.8rem',
                    padding: '0.4rem 0.8rem',
                    marginRight: '0.5rem',
                  }}
                >
                  ✏️
                </button>
                <button
                  onClick={handleDeleteTopic}
                  disabled={deletingTopic}
                  className="btn btn-danger"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                >
                  {deletingTopic ? 'Удаление...' : '🗑️'}
                </button>
              </div>
            </>
          )}
        </div>



      {/* Список уроков */}
      {lessons.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <h4 style={{ marginBottom: '1rem', color: '#4a5568' }}>Уроки:</h4>
          {lessons.map(lesson => (
            <LessonEditor
              key={lesson.id}
              lesson={lesson}
              onUpdate={onUpdate}
              onDeleteLesson={handleDeleteLesson}
            />
          ))}
        </div>
      )}
      {/* Форма добавления урока */}
      <form onSubmit={handleAddLesson} className="form-group">
        <input
          type="text"
          value={lessonTitle}
          onChange={(e) => setLessonTitle(e.target.value)}
          placeholder="Название урока"
          required
          disabled={loading}
          style={{ marginBottom: '0.5rem' }}
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
          style={{ fontSize: '0.9rem' }}
        >
          {loading ? 'Добавление...' : '➕ Добавить урок'}
        </button>
      </form>
      {lessons.length === 0 && (
        <p style={{ color: '#718096', fontStyle: 'italic', marginTop: '1rem' }}>
          Пока нет уроков. Добавьте первый урок выше.
        </p>
      )}
    </div>
  );
};

export default TopicEditor;
