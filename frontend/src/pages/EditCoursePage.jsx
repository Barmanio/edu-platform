// src/pages/EditCoursePage.jsx
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import CreateTopicForm from '../components/CreateTopicForm';
import TopicEditor from '../components/TopicEditor';

export default function EditCoursePage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [topics, setTopics] = useState([]);
  const [error, setError] = useState('');
  const [editingCourse, setEditingCourse] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // ✅ Единая функция загрузки данных
  const loadCourseData = useCallback(async () => {
    try {
      const response = await fetch(`/api/course/${courseId}`, {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setCourse(data.course);
        setCourseTitle(data.course.title); // Устанавливаем текущее название
        setTopics(data.topics || []);
      } else {
        setError('Курс не найден');
      }
    } catch (err) {
      setError('Ошибка загрузки курса');
    }
  }, [courseId]);

  // ✅ Функция обновления названия курса
  const handleUpdateCourse = async () => {
    if (!courseTitle.trim()) {
      alert('Название курса не может быть пустым');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('course_id', courseId);
      formData.append('title', courseTitle.trim());

      const response = await fetch('/api/admin/update-course', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (response.ok) {
        setEditingCourse(false);
        // Обновляем данные курса
        await loadCourseData();
        alert('Название курса обновлено');
      } else {
        const result = await response.json();
        alert(result.error || 'Не удалось обновить курс');
      }
    } catch (err) {
      alert('Ошибка сети при обновлении курса');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Функция удаления курса
  const handleDeleteCourse = async () => {
    if (!window.confirm('Вы уверены, что хотите удалить этот курс? Это действие нельзя отменить. Все темы и уроки также будут удалены.')) {
      return;
    }

    setDeleteLoading(true);
    try {
      const response = await fetch('/api/admin/delete-course', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course_id: courseId }),
        credentials: 'include'
      });

      const result = await response.json();

      if (response.ok) {
        alert('Курс успешно удален');
        navigate('/admin/courses'); // Перенаправляем на страницу управления курсами
      } else {
        alert(result.error || 'Не удалось удалить курс');
      }
    } catch (err) {
      alert('Ошибка сети при удалении курса');
    } finally {
      setDeleteLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleTopicDeleted = () => {
    loadCourseData(); // Просто перезагружаем данные
  };

  useEffect(() => {
    if (courseId) {
      loadCourseData();
    }
  }, [courseId, loadCourseData]);

  // ✅ Правильное обновление после добавления темы
  const handleTopicAdded = () => {
    loadCourseData(); // Перезагружаем данные с сервера
  };

  if (error) {
    return (
      <div className="container">
        <div style={{
          backgroundColor: '#fff5f5',
          color: '#c53030',
          padding: '1rem',
          borderRadius: '8px',
          border: '1px solid #feb2b2',
          textAlign: 'center',
        }}>
          ❌ {error}
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '2rem 0' }}>
        <p>Загрузка курса...</p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        {/* Заголовок с возможностью редактирования */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          {editingCourse ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
              <input
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  border: '1px solid #e2e8f0',
                  borderRadius: '4px'
                }}
                placeholder="Введите название курса"
                disabled={loading}
              />
              <button
                onClick={handleUpdateCourse}
                className="btn btn-sm"
                disabled={loading}
              >
                {loading ? '⏳' : '✅'}
              </button>
              <button
                onClick={() => {
                  setEditingCourse(false);
                  setCourseTitle(course.title);
                }}
                className="btn btn-outline btn-sm"
                disabled={loading}
              >
                ❌
              </button>
            </div>
          ) : (
            <>
              <h1 style={{ margin: 0, color: '#2b6cb0' }}>
                <strong>{course.title}</strong>
              </h1>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => setEditingCourse(true)}
                  className="btn btn-outline"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                >
                  ✏️ Изменить название
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="btn btn-danger"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
                  disabled={deleteLoading}
                >
                  {deleteLoading ? '⏳' : '🗑️ Удалить курс'}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Статистика курса */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '1.5rem',
          padding: '1rem',
          backgroundColor: '#f7fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: '#718096' }}>Тем</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2b6cb0' }}>
              {topics.length}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: '#718096' }}>Уроков</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2b6cb0' }}>
              {topics.reduce((total, topic) => total + (topic.lessons?.length || 0), 0)}
            </div>
          </div>
        </div>

        <div style={{
          marginTop: '2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
        }}>
          {topics.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#718096', fontStyle: 'italic' }}>
              Добавьте первую тему
            </p>
          ) : (
            topics.map((topic) => (
              <TopicEditor
                key={topic.id}
                topic={topic}
                lessons={topic.lessons || []}
                courseId={courseId}
                onUpdate={loadCourseData} // ✅ Также обновляем при изменениях
                onDeleteTopic={handleTopicDeleted}
              />
            ))
          )}
          <CreateTopicForm courseId={courseId} onTopicCreated={handleTopicAdded} />
        </div>

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <button
            onClick={() => navigate(-1)}
            className="btn btn-outline"
            style={{ fontSize: '0.95rem', padding: '0.5rem 1rem' }}
          >
            ← Назад
          </button>
        </div>

        {/* Модальное окно подтверждения удаления */}
        {showDeleteConfirm && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
          }}>
            <div style={{
              background: 'white',
              padding: '2rem',
              borderRadius: '8px',
              maxWidth: '400px',
              textAlign: 'center',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            }}>
              <h3 style={{ margin: '0 0 1rem 0', color: '#2d3748' }}>Подтверждение удаления</h3>
              <p style={{ color: '#4a5568', marginBottom: '1.5rem' }}>
                Вы уверены, что хотите удалить курс <strong>"{course.title}"</strong>?
                Это действие нельзя отменить. Все темы, уроки и связанные материалы будут удалены.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                <button
                  onClick={handleDeleteCourse}
                  disabled={deleteLoading}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: '#e53e3e',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    fontWeight: '500',
                    cursor: deleteLoading ? 'not-allowed' : 'pointer',
                    opacity: deleteLoading ? 0.7 : 1,
                  }}
                >
                  {deleteLoading ? 'Удаление...' : 'Да, удалить'}
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  style={{
                    padding: '0.5rem 1rem',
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