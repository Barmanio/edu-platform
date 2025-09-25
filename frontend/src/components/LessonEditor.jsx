// src/components/LessonEditor.jsx
import React, { useState, useEffect } from 'react';
import QuizEditor from './QuizEditor';
import RichTextEditor from './RichTextEditor';
import QuizEditorForm from './QuizEditorForm';

const LessonEditor = ({ lesson, onUpdate, onDeleteLesson }) => {
  const [showAddPageForm, setShowAddPageForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState(false);
  const [lessonTitle, setLessonTitle] = useState(lesson.title);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [newPage, setNewPage] = useState({
    type: 'theory',
    title: '',
    content: '',
    task_id: ''
  });
  const [editingPage, setEditingPage] = useState(null);
  const [editPageData, setEditPageData] = useState({
    title: '',
    content: '',
    task_id: ''
  });
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [quizzes, setQuizzes] = useState([]);
  const [selectedPageId, setSelectedPageId] = useState(null);
  const [draggedPage, setDraggedPage] = useState(null);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await fetch('/api/admin/all-tasks', {
          credentials: 'include'
        });
        if (response.ok) {
          const data = await response.json();
          setTasks(data.tasks || []);
        }
      } catch (err) {
        console.error('Ошибка загрузки задач:', err);
      }
    };
    fetchTasks();
  }, []);


  const handleSaveQuiz = async (updatedQuiz) => {
    try {
      const response = await fetch('/api/admin/update-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedQuiz),
        credentials: 'include'
      });

      if (response.ok) {
        loadQuizzes(selectedPageId);
        setEditingQuiz(null);
      } else {
        alert('Не удалось обновить вопрос');
      }
    } catch (err) {
      alert('Ошибка сети при обновлении вопроса');
    }
  };

  const handleUpdateLesson = async () => {
    if (!lessonTitle.trim()) return;

    try {
      const formData = new FormData();
      formData.append('lesson_id', lesson.id);
      formData.append('title', lessonTitle.trim());

      const response = await fetch('/api/admin/update-lesson', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (response.ok) {
        setEditingLesson(false);
        onUpdate();
      } else {
        alert('Не удалось обновить урок');
      }
    } catch (err) {
      alert('Ошибка сети');
    }
  };

  const handleDeleteLesson = async () => {
    if (!window.confirm('Вы уверены, что хотите удалить урок и все его страницы?')) return;

    try {
      const response = await fetch(`/api/admin/lessons/${lesson.id}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        alert('Урок удалён');
        onUpdate();
      } else {
        const data = await response.json().catch(() => ({}));
        alert(`Ошибка: ${data.error || 'Неизвестная ошибка'}`);
      }
    } catch (err) {
      console.error('Ошибка удаления урока:', err);
      alert('Ошибка сети. Проверь, работает ли сервер.');
    }
  };

  const loadQuizzes = async (pageId) => {
    if (!pageId) return;
    try {
      const response = await fetch(`/api/admin/quiz/${pageId}`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        const quizData = data.questions || data.quizzes || [];
        setQuizzes(Array.isArray(quizData) ? quizData : []);
      }
    } catch (err) {
      console.error('Ошибка загрузки тестов:', err);
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    if (!window.confirm('Удалить вопрос?')) return;
    try {
      const response = await fetch('/api/admin/delete-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quiz_id: quizId }),
        credentials: 'include'
      });
      if (response.ok) {
        loadQuizzes(selectedPageId);
      } else {
        alert('Не удалось удалить вопрос');
      }
    } catch (err) {
      alert('Ошибка сети');
    }
  };

  const handleAddPage = async (e) => {
    e.preventDefault();
    if (!newPage.title.trim()) return;

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('lesson_id', lesson.id);
      formData.append('page_type', newPage.type);
      formData.append('title', newPage.title);
      formData.append('content', newPage.content);

      if (newPage.type === 'task' && newPage.task_id) {
        formData.append('task_id', newPage.task_id);
      }

      const response = await fetch('/api/admin/add-page', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (response.ok) {
        setNewPage({ type: 'theory', title: '', content: '', task_id: '' });
        setShowAddPageForm(false);
        onUpdate();
      } else {
        alert('Не удалось добавить страницу');
      }
    } catch (err) {
      alert('Ошибка сети');
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePage = async (pageId) => {
    if (!window.confirm('Удалить страницу?')) return;

    try {
      const response = await fetch('/api/admin/delete-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page_id: pageId }),
        credentials: 'include'
      });

      if (response.ok) {
        onUpdate();
      } else {
        alert('Не удалось удалить страницу');
      }
    } catch (err) {
      alert('Ошибка сети');
    }
  };

  const handleEditPage = (page) => {
    setEditingPage(page.id);
    setEditPageData({
      title: page.title,
      content: page.content || '',
      task_id: page.task_id || ''
    });
  };

  const handleUpdatePage = async (pageId) => {
    if (!editPageData.title.trim()) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('page_id', pageId);
      formData.append('title', editPageData.title.trim());
      formData.append('content', editPageData.content);
      if (editPageData.task_id) formData.append('task_id', editPageData.task_id);

      const response = await fetch('/api/admin/update-page', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (response.ok) {
        setEditingPage(null);
        setEditPageData({ title: '', content: '', task_id: '' });
        onUpdate();
      } else {
        alert('Не удалось обновить страницу');
      }
    } catch (err) {
      alert('Ошибка сети');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingPage(null);
    setEditPageData({ title: '', content: '', task_id: '' });
  };

  const handleShowQuizzes = (page) => {
    setSelectedPageId(page.id);
    loadQuizzes(page.id);
  };

  const handleHideQuizzes = () => {
    setSelectedPageId(null);
    setQuizzes([]);
  };

  // Функции для перетаскивания
  const handleDragStart = (e, page) => {
    // Не позволяем перетаскивать, если страница в режиме редактирования
    if (editingPage === page.id) {
      e.preventDefault();
      return;
    }
    setDraggedPage(page);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', page.id.toString());
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, targetPage) => {
    e.preventDefault();
    if (!draggedPage || draggedPage.id === targetPage.id || editingPage === targetPage.id) return;

    try {
      // Определяем новую позицию на основе индекса целевой страницы
      const targetIndex = lesson.pages.findIndex(p => p.id === targetPage.id);
      const newPosition = targetIndex + 1; // Позиции обычно начинаются с 1

      const response = await fetch('/api/admin/update-page-position', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page_id: draggedPage.id,
          new_position: newPosition,
          lesson_id: lesson.id
        }),
        credentials: 'include'
      });

      const result = await response.json();

      if (response.ok) {
        onUpdate(); // Обновляем список страниц
      } else {
        alert(result.error || 'Не удалось изменить порядок страниц');
      }
    } catch (err) {
      alert('Ошибка сети при изменении порядка страниц');
    }

    setDraggedPage(null);
  };

  return (
    <div style={{
      border: '1px solid #e2e8f0',
      borderRadius: '12px',
      padding: '1.5rem',
      marginBottom: '1.5rem',
      backgroundColor: '#ffffff'
    }}>
      {/* Заголовок урока */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        {editingLesson ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
            <input
              type="text"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              style={{ flex: 1, padding: '0.5rem' }}
            />
            <button onClick={handleUpdateLesson} className="btn btn-sm">
              ✅
            </button>
            <button onClick={() => setEditingLesson(false)} className="btn btn-outline btn-sm">
              ❌
            </button>
          </div>
        ) : (
          <>
            <h3 style={{ margin: 0, color: '#2b6cb0' }}>{lesson.title}</h3>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setEditingLesson(true)}
                className="btn btn-outline"
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
              >
                ✏️
              </button>
              <button
                onClick={handleDeleteLesson}
                className="btn btn-danger"
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
              >
                🗑️
              </button>
            </div>
          </>
        )}
      </div>

      {/* Список страниц с возможностью перетаскивания */}
      {lesson.pages && lesson.pages.length > 0 && (
        <div>
          <h4 style={{ marginBottom: '1rem', color: '#4a5568' }}>Страницы урока:</h4>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {/* Сортируем страницы по позиции */}
            {lesson.pages
              .sort((a, b) => (a.position || 0) - (b.position || 0))
              .map((page, index) => (
                <li
                  key={page.id}
                  draggable={editingPage !== page.id} // Отключаем перетаскивание при редактировании
                  onDragStart={(e) => handleDragStart(e, page)}
                  onDragOver={handleDragOver}
                  onDragEnter={(e) => {
                    if (draggedPage && draggedPage.id !== page.id && editingPage !== page.id) {
                      e.currentTarget.style.border = '2px dashed #4299e1';
                      e.currentTarget.style.backgroundColor = '#ebf8ff';
                    }
                  }}
                  onDragLeave={(e) => {
                    if (draggedPage && draggedPage.id !== page.id && editingPage !== page.id) {
                      e.currentTarget.style.border = '2px dashed transparent';
                      e.currentTarget.style.backgroundColor = '#f8fafc';
                    }
                  }}
                  onDrop={(e) => handleDrop(e, page)}
                  style={{
                    padding: '0.75rem',
                    marginBottom: '0.5rem',
                    backgroundColor: '#f8fafc',
                    border: '2px dashed transparent',
                    borderRadius: '8px',
                    cursor: editingPage === page.id ? 'default' : 'move', // Меняем курсор
                    transition: 'all 0.2s ease',
                    opacity: draggedPage?.id === page.id ? 0.5 : 1,
                    transform: draggedPage?.id === page.id ? 'scale(0.98)' : 'scale(1)'
                  }}
                >
                  {editingPage === page.id ? (
                    <div>
                      <div className="form-group">
                        <label>Название страницы</label>
                        <input
                          type="text"
                          value={editPageData.title}
                          onChange={(e) => setEditPageData({...editPageData, title: e.target.value})}
                          required
                        />
                      </div>

                      {(page.type === 'theory') && (
                        <div className="form-group">
                          <label>Содержание</label>
                          <RichTextEditor
                            value={editPageData.content}
                            onChange={(content) => setEditPageData({...editPageData, content})}
                          />
                        </div>
                      )}

                      {page.type === 'task' && (
                        <div className="form-group">
                          <label>Выберите задачу</label>
                          <select
                            value={editPageData.task_id}
                            onChange={(e) => setEditPageData({...editPageData, task_id: e.target.value})}
                          >
                            <option value="">-- Выберите задачу --</option>
                            {tasks.map(task => (
                              <option key={task.id} value={task.id}>
                                {task.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                        <button
                          onClick={() => handleUpdatePage(page.id)}
                          className="btn btn-sm"
                        >
                          ✅ Сохранить
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="btn btn-outline btn-sm"
                        >
                          ❌ Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div>
                          <span style={{ fontWeight: '500' }}>
                            {index + 1}. {page.title}
                          </span>
                          <span style={{
                            fontSize: '0.8rem',
                            color: '#718096',
                            marginLeft: '0.5rem',
                            padding: '0.2rem 0.5rem',
                            backgroundColor: '#e2e8f0',
                            borderRadius: '4px'
                          }}>
                            {page.type === 'theory' && '📚 Теория'}
                            {page.type === 'test' && '🧪 Тестирование'}
                            {page.type === 'task' && '🎯 Задача:'+(page.task_title || page.task_id)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.3rem' }}>
                          <button
                            onClick={() => handleEditPage(page)}
                            className="btn btn-outline"
                            style={{ fontSize: '0.75rem', padding: '0.3rem 0.4rem' }}
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => handleDeletePage(page.id)}
                            className="btn btn-danger"
                            style={{ fontSize: '0.75rem', padding: '0.3rem 0.4rem' }}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>

                      {/* Управление тестами */}
                      {page.type === 'test' && (
                      <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                        <h5 style={{ marginBottom: '0.5rem' }}>Вопросы теста:</h5>
                        {selectedPageId === page.id ? (
                          <>
                            {quizzes.length === 0 ? (
                              <p style={{ color: '#718096', fontStyle: 'italic' }}>Пока нет вопросов</p>
                            ) : (
                              <ul style={{ marginBottom: '1rem' }}>
                                {quizzes.map(quiz => (
                                  <li key={quiz.id} style={{
                                    marginBottom: '0.5rem',
                                    padding: '0.5rem',
                                    backgroundColor: 'white',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '4px'
                                  }}>
                                    {/* Редактирование вопроса прямо здесь */}
                                    {editingQuiz === quiz.id ? (
                                      <QuizEditorForm
                                        quiz={quiz}
                                        onSave={handleSaveQuiz}
                                        onCancel={() => setEditingQuiz(null)}
                                      />
                                    ) : (
                                      <>
                                        <div style={{
                                          display: 'flex',
                                          justifyContent: 'space-between',
                                          alignItems: 'center',
                                          marginBottom: '0.5rem'
                                        }}>
                                          <div style={{ flex: 1 }}>
                                            <strong>{quiz.question}</strong>
                                            <span style={{ fontSize: '0.8rem', color: '#718096', marginLeft: '0.5rem', display: 'block' }}>
                                              {quiz.question_type === 'single' ? '✅ Один ответ' :
                                               quiz.question_type === 'multiple' ? '☑️ Несколько ответов' : '📝 Текстовый ответ'}
                                            </span>
                                            {quiz.options && (
                                              <div style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
                                                {quiz.options.map(opt => (
                                                  <div key={opt.id} style={{
                                                    color: opt.is_correct ? '#2f855a' : '#4a5568',
                                                    fontWeight: opt.is_correct ? '600' : 'normal'
                                                  }}>
                                                    {opt.option_text} {opt.is_correct && '✓'}
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                            {quiz.correct_answer && (
                                              <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#2f855a' }}>
                                                Правильный ответ: {quiz.correct_answer}
                                              </div>
                                            )}
                                          </div>
                                          <div style={{ display: 'flex', gap: '0.3rem' }}>
                                            <button
                                              onClick={() => setEditingQuiz(quiz.id)}
                                              className="btn btn-outline"
                                              style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                                              title="Редактировать вопрос"
                                            >
                                              ✏️
                                            </button>
                                            <button
                                              onClick={() => handleDeleteQuiz(quiz.id)}
                                              className="btn btn-danger"
                                              style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                                              title="Удалить вопрос"
                                            >
                                              🗑️
                                            </button>
                                          </div>
                                        </div>
                                      </>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            )}
                            <QuizEditor pageId={page.id} onQuizAdded={() => loadQuizzes(page.id)} />
                            <button
                              onClick={handleHideQuizzes}
                              className="btn btn-outline"
                              style={{ marginTop: '1rem' }}
                            >
                              Скрыть вопросы
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleShowQuizzes(page)}
                            className="btn btn-outline"
                            style={{ fontSize: '0.8rem' }}
                          >
                            📝 Управление вопросами
                          </button>
                        )}
                      </div>
                    )}
                    </>
                  )}
                </li>
              ))}
          </ul>
        </div>
      )}

      {/* Кнопка добавления страницы */}
      {!showAddPageForm && (
        <button
          onClick={() => setShowAddPageForm(true)}
          className="btn"
          style={{ marginBottom: '1rem' }}
        >
          ➕ Добавить страницу
        </button>
      )}

      {/* Форма добавления страницы */}
      {showAddPageForm && (
        <form onSubmit={handleAddPage} style={{
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          padding: '1rem',
          marginBottom: '1rem',
          backgroundColor: '#f8fafc'
        }}>
          <h4 style={{ marginBottom: '1rem' }}>Добавить страницу</h4>

          <div className="form-group">
            <label>Тип страницы</label>
            <select
              value={newPage.type}
              onChange={(e) => setNewPage({ ...newPage, type: e.target.value })}
              required
            >
              <option value="theory">📚 Теория</option>
              <option value="task">🎯 Задача</option>
              <option value="test">🧪 Тестирование</option>
            </select>
          </div>

          <div className="form-group">
            <label>Название страницы</label>
            <input
              type="text"
              value={newPage.title}
              onChange={(e) => setNewPage({ ...newPage, title: e.target.value })}
              placeholder="Введите название страницы"
              required
            />
          </div>

          {(newPage.type === 'theory') && (
            <div className="form-group">
              <label>Содержание</label>
              <RichTextEditor
                value={newPage.content}
                onChange={(content) => setNewPage({ ...newPage, content })}
                placeholder="Введите содержание страницы..."
              />
            </div>
          )}

          {newPage.type === 'task' && (
            <div className="form-group">
              <label>Выберите задачу</label>
              <select
                value={newPage.task_id}
                onChange={(e) => setNewPage({ ...newPage, task_id: e.target.value })}
                required
              >
                <option value="">-- Выберите задачу --</option>
                {tasks.map(task => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? 'Добавление...' : 'Добавить страницу'}
            </button>
            <button
              type="button"
              onClick={() => setShowAddPageForm(false)}
              className="btn btn-outline"
            >
              Отмена
            </button>
          </div>
        </form>
      )}


    </div>
  );
};

export default LessonEditor;