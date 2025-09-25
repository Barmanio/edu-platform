// src/pages/CoursePage.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageViewer from '../components/PageViewer';

export default function CoursePage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [courseData, setCourseData] = useState(null);
  const [currentTopicIndex, setCurrentTopicIndex] = useState(0);
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [completedPageIds, setCompletedPageIds] = useState([]);
  const [completedTaskIds, setCompletedTaskIds] = useState([]);

  // --- Используем useMemo для стабильных вычислений ---
  const topics = useMemo(() => courseData?.topics || [], [courseData]);
  const currentTopic = useMemo(() => courseData?.topics?.[currentTopicIndex] || null, [courseData, currentTopicIndex]);
  const currentLesson = useMemo(() => currentTopic?.lessons?.[currentLessonIndex] || null, [currentTopic, currentLessonIndex]);
  const currentPage = useMemo(() => currentLesson?.pages?.[currentPageIndex] || null, [currentLesson, currentPageIndex]);

  const allPageIds = useMemo(() =>
    topics.flatMap(topic =>
      topic.lessons.flatMap(lesson => lesson.pages?.map(page => page.id) || [])
    ), [topics]);

  // Вспомогательная функция для поиска страницы по ID
  const findPageById = useCallback((pageId) => {
    for (const topic of topics) {
      for (const lesson of topic.lessons) {
        const page = lesson.pages?.find(p => p.id === pageId);
        if (page) return page;
      }
    }
    return null;
  }, [topics]);

  // Функция для проверки выполнения страницы (учитывает тип страницы)
  const isPageCompleted = useCallback((page) => {
    if (page.type === 'task' && page.task_id) {
      // Для задач проверяем выполнение по task_id
      return completedTaskIds.includes(page.task_id);
    } else {
      // Для теории и тестов проверяем по page_id
      return completedPageIds.includes(page.id);
    }
  }, [completedPageIds, completedTaskIds]);

  const completedCount = useMemo(() =>
    allPageIds.filter(id => {
      const page = findPageById(id);
      return page ? isPageCompleted(page) : false;
    }).length,
    [allPageIds, findPageById, isPageCompleted]
  );

  const totalPageCount = useMemo(() => allPageIds.length, [allPageIds]);
  const progressPercent = useMemo(() =>
    totalPageCount > 0 ? (completedCount / totalPageCount) * 100 : 0,
    [totalPageCount, completedCount]
  );

  // Функция для отметки выполнения задачи
  const handleTaskComplete = useCallback(async (taskId, pageId) => {
    try {
      const response = await fetch('/api/complete-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page_id: pageId }),
        credentials: 'include',
      });

      if (response.ok) {
        setCompletedPageIds(prev =>
          prev.includes(pageId) ? prev : [...prev, pageId]
        );
        setCompletedTaskIds(prev =>
          prev.includes(taskId) ? prev : [...prev, taskId]
        );
      }
    } catch (err) {
      console.error('Ошибка при завершении задачи:', err);
    }
  }, []);

  // Отмечаем страницу как пройденную
  const handleComplete = useCallback(async () => {
    if (!currentPage) return;

    if (currentPage.type === 'theory') {
      try {
        const response = await fetch('/api/complete-page', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ page_id: currentPage.id }),
          credentials: 'include',
        });

        if (response.ok && !completedPageIds.includes(currentPage.id)) {
          setCompletedPageIds(prev => [...prev, currentPage.id]);
        }
      } catch (err) {
        console.error('Сетевая ошибка:', err);
      }
    }
  }, [currentPage, completedPageIds]);

  // Переход к следующей странице
  const goToNextPage = useCallback(() => {
    if (currentPage?.type === 'theory') {
      handleComplete();
    }

    if (currentPageIndex < currentLesson.pages.length - 1) {
      setCurrentPageIndex(currentPageIndex + 1);
    } else if (currentLessonIndex < currentTopic.lessons.length - 1) {
      setCurrentLessonIndex(currentLessonIndex + 1);
      setCurrentPageIndex(0);
    } else if (currentTopicIndex < topics.length - 1) {
      setCurrentTopicIndex(currentTopicIndex + 1);
      setCurrentLessonIndex(0);
      setCurrentPageIndex(0);
    } else {
      alert('🎉 Поздравляем Вы завершили курс!');
    }
  }, [currentPage, currentPageIndex, currentLesson, currentLessonIndex, currentTopic, currentTopicIndex, topics.length, handleComplete]);

  // Переход к предыдущей странице
  const goToPrevPage = useCallback(() => {
    if (currentPageIndex > 0) {
      setCurrentPageIndex(currentPageIndex - 1);
    } else if (currentLessonIndex > 0) {
      const prevLesson = currentTopic.lessons[currentLessonIndex - 1];
      setCurrentLessonIndex(currentLessonIndex - 1);
      setCurrentPageIndex(prevLesson.pages?.length - 1 || 0);
    } else if (currentTopicIndex > 0) {
      const prevTopic = topics[currentTopicIndex - 1];
      const prevLesson = prevTopic.lessons?.[prevTopic.lessons.length - 1];
      setCurrentTopicIndex(currentTopicIndex - 1);
      setCurrentLessonIndex(prevTopic.lessons?.length - 1 || 0);
      setCurrentPageIndex(prevLesson?.pages?.length - 1 || 0);
    }
  }, [currentPageIndex, currentLessonIndex, currentTopic, currentTopicIndex, topics]);

  // Загружаем данные курса и прогресс пользователя
  useEffect(() => {
    const fetchCourse = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/course/${courseId}`, {
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json();
          setCourseData(data);

          try {
            const progressResponse = await fetch('/api/user/progress', {
              credentials: 'include',
            });
            if (progressResponse.ok) {
              const progressData = await progressResponse.json();
              setCompletedPageIds(progressData.completed_page_ids || []);
            } else {
              console.warn('Не удалось загрузить прогресс пользователя');
              setCompletedPageIds([]);
            }
          } catch (err) {
            console.error('Ошибка при загрузке прогресса:', err);
            setCompletedPageIds([]);
          }

        } else if (response.status === 404) {
          setError('Курс не найден');
        } else if (response.status === 401) {
          navigate('/login');
          return;
        } else {
          setError('Ошибка загрузки курса');
        }
      } catch (err) {
        setError('Ошибка сети');
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [courseId, navigate]);

  // Проверяем выполнение задач после загрузки курса
  useEffect(() => {
    if (courseData) {
      const checkTasks = async () => {
        const topics = courseData.topics || [];
        const allTaskIds = topics.flatMap(topic =>
          topic.lessons.flatMap(lesson =>
            lesson.pages
              ?.filter(page => page.type === 'task' && page.task_id)
              ?.map(page => page.task_id) || []
          )
        );

        const completedTasks = [];
        for (const taskId of allTaskIds) {
          try {
            const response = await fetch(`/api/user/task-status/${taskId}`, {
              credentials: 'include',
            });
            if (response.ok) {
              const data = await response.json();
              if (data.completed) {
                completedTasks.push(taskId);
              }
            }
          } catch (err) {
            console.warn(`Не удалось проверить статус задачи ${taskId}:`, err);
          }
        }

        setCompletedTaskIds(completedTasks);
      };

      checkTasks();
    }
  }, [courseData]);

  // --- Навигация по страницам урока ---
  const renderLessonPageNavigation = useCallback(() => {
    if (!currentLesson || !currentLesson.pages) return null;

    const pages = currentLesson.pages;

    return (
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.6rem',
          padding: '0.8rem',
          backgroundColor: '#f8fafc',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          marginBottom: '1.5rem',
          justifyContent: 'center',
        }}
      >
        {pages.map((page, index) => {
          const isCompleted = isPageCompleted(page);
          const isCurrent = currentPageIndex === index;

          let symbol = '';
          if (page.type === 'test') symbol = '?';
          if (page.type === 'task') symbol = '</>';

          let borderColor = '#cbd5e1';
          let bgColor = '#fff';
          let textColor = '#4a5568';

          if (page.type === 'test') {
            borderColor = isCompleted ? '#48bb78' : (isCurrent ? '#2b6cb0' : '#cbd5e1');
            bgColor = isCompleted ? '#48bb78' : '#fff';
            textColor = isCompleted ? '#fff' : '#4a5568';
          } else {
            borderColor = isCurrent ? '#2b6cb0' : isCompleted ? '#48bb78' : '#cbd5e1';
            bgColor = isCompleted ? '#48bb78' : '#fff';
            textColor = isCompleted ? '#fff' : '#4a5568';
          }

          return (
            <button
              key={page.id}
              onClick={() => setCurrentPageIndex(index)}
              title={`Стр. ${index + 1}: ${
                page.type === 'test'
                  ? (isCompleted ? 'Тест — пройден' : 'Тест — не пройден')
                  : page.type === 'task'
                    ? (isCompleted ? 'Задача — решена' : 'Задача — не решена')
                    : (isCompleted ? 'Теория — прочитана' : 'Теория — не прочитана')
              }`}
              style={{
                width: '44px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.95rem',
                fontWeight: symbol ? 'bold' : 'normal',
                color: textColor,
                backgroundColor: bgColor,
                border: `2px solid ${borderColor}`,
                borderRadius: '6px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: isCurrent ? '0 0 0 4px #bee3f8' : 'none',
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'scale(1.1)';
                e.target.style.boxShadow = '0 0 0 4px #81e6d9';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'scale(1)';
                e.target.style.boxShadow = isCurrent ? '0 0 0 4px #bee3f8' : 'none';
              }}
            >
              {symbol}
            </button>
          );
        })}
      </div>
    );
  }, [currentLesson, currentPageIndex, isPageCompleted]);

  // --- Навигация по курсу (сайдбар) ---
  const sidebarStyle = {
    width: '260px',
    padding: '1rem',
    backgroundColor: '#f7fafc',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    height: 'fit-content',
    overflowY: 'auto',
    fontSize: '0.95rem',
    flexShrink: 0,
  };

  const renderCourseNavigation = () => {
    return (
      <div>
        <h3 style={{
          margin: '0 0 1rem 0',
          fontSize: '1.1rem',
          color: '#2c5282',
          fontWeight: '600',
        }}>
          Содержание курса
        </h3>

        {topics.map((topic, topicIdx) => (
          <div key={topic.id} style={{ marginBottom: '1.3rem' }}>
            <h4 style={{
              fontSize: '1rem',
              fontWeight: '600',
              color: '#4a5568',
              marginBottom: '0.5rem',
            }}>
              Тема {topicIdx + 1}: {topic.title}
            </h4>

            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {topic.lessons.map((lesson, lessonIdx) => {
                // Урок считается завершенным, если все его страницы завершены
                const isLessonCompleted = lesson.pages?.every(page =>
                  isPageCompleted(page)
                );
                const isFirstPageOfLesson = currentTopicIndex === topicIdx &&
                  currentLessonIndex === lessonIdx &&
                  currentPageIndex === 0;

                return (
                  <li key={lesson.id}>
                    <button
                      onClick={() => {
                        setCurrentTopicIndex(topicIdx);
                        setCurrentLessonIndex(lessonIdx);
                        setCurrentPageIndex(0);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.5rem 0.7rem',
                        width: '100%',
                        textAlign: 'left',
                        backgroundColor: isFirstPageOfLesson ? '#bee3f8' : 'transparent',
                        color: isFirstPageOfLesson ? '#2b6cb0' : '#4a5568',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.95rem',
                        transition: 'background-color 0.2s',
                      }}
                      onMouseOver={(e) => {
                        if (!isFirstPageOfLesson) e.target.style.backgroundColor = '#ebf8ff';
                      }}
                      onMouseOut={(e) => {
                        if (!isFirstPageOfLesson) e.target.style.backgroundColor = 'transparent';
                      }}
                    >
                      {isLessonCompleted ? (
                        <span style={{ color: '#38a169', fontSize: '1rem' }}>✅</span>
                      ) : (
                        <span style={{ color: '#feb2b2', fontSize: '0.8rem' }}>●</span>
                      )}
                      {lesson.title}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    );
  };

  // --- Загрузка ---
  if (loading) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Загрузка курса...</p>
        </div>
      </div>
    );
  }

  // --- Ошибки ---
  if (error) {
    return (
      <div className="container">
        <div className="card">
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
          <div style={{ textAlign: 'center', marginTop: '1rem' }}>
            <button onClick={() => navigate('/')} className="btn">
              ← На главную
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!courseData || topics.length === 0) {
    return (
      <div className="container">
        <div className="card">
          <div style={{
            backgroundColor: '#fff5f5',
            color: '#c53030',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #feb2b2',
            textAlign: 'center',
          }}>
            ❌ Курс пуст или не найден
          </div>
        </div>
      </div>
    );
  }

  // --- Основной рендер ---
  return (
    <div className="container" style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '1.5rem',
      marginTop: '1rem',
      minHeight: '100vh',
    }}>
      {/* Заголовок курса, темы и урока - ВЕРХ */}
      <div
        className="course-header"
        style={{
          padding: '1.5rem',
          backgroundColor: '#f7fafc',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          marginBottom: '0',
        }}
      >
        <h1 style={{ margin: '0 0 0.5rem 0', color: '#2b6cb0', fontSize: '2rem' }}>
          {courseData?.course?.title || 'Загрузка...'}
        </h1>

        {currentTopic && currentLesson && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <span style={{ color: '#4a5568', fontSize: '1.1rem', fontWeight: '500' }}>
              Тема {currentTopicIndex + 1}: {currentTopic.title}
            </span>
            <span style={{ color: '#718096', fontSize: '1.1rem' }}>•</span>
            <span style={{ color: '#4a5568', fontSize: '1.1rem', fontWeight: '500' }}>
              Урок {currentLessonIndex + 1}: {currentLesson.title}
            </span>
            <span style={{ color: '#718096', fontSize: '1.1rem' }}>•</span>
            <span style={{ color: '#4a5568', fontSize: '1.1rem' }}>
              Страница {currentPageIndex + 1} из {currentLesson.pages?.length || 0}
            </span>
          </div>
        )}

        {/* Прогресс-бар курса */}
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem',
          backgroundColor: '#ebf8ff',
          borderRadius: '8px',
          border: '1px solid ',
          fontSize: '0.95rem',
          color: '#2c5282',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: '0.5rem',
            alignItems: 'center',
          }}>
            <span>Общий прогресс курса:</span>
            <span><strong>{Math.round(progressPercent)}%</strong> ({completedCount}/{totalPageCount})</span>
          </div>
          <div style={{
            height: '10px',
            backgroundColor: '#cbd5e1',
            borderRadius: '5px',
            overflow: 'hidden',
          }}>
            <div
              style={{
                width: `${progressPercent}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #3182ce, #4c8bf5)',
                transition: 'width 0.3s ease',
                borderRadius: '5px',
              }}
            />
          </div>
        </div>
      </div>

      {/* Основной контент с сайдбаром и страницей */}
      <div style={{
        display: 'flex',
        gap: '2rem',
        alignItems: 'flex-start',
      }}>
        {/* Левый сайдбар — навигация по курсу */}
        <div style={sidebarStyle}>
          {renderCourseNavigation()}
        </div>

        {/* Правая часть — контент урока */}
        <div style={{ flex: 1 }}>
          {renderLessonPageNavigation()}

          {/* Просмотр страницы */}
          {currentPage ? (
            <PageViewer
              page={currentPage}
              onBack={goToPrevPage}
              onComplete={handleComplete}
              onTestComplete={(pageId, result) => {
                if (result.passed && !completedPageIds.includes(pageId)) {
                  setCompletedPageIds(prev => [...prev, pageId]);
                }
              }}
              onTaskComplete={(taskId) => {
                if (currentPage && !completedTaskIds.includes(taskId)) {
                  handleTaskComplete(taskId, currentPage.id);
                }
              }}
            />
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
              <p>Страница не найдена</p>
            </div>
          )}

          {/* Кнопки навигации */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '2rem',
            marginBottom: '3rem',
          }}>
            {!(currentTopicIndex === 0 && currentLessonIndex === 0 && currentPageIndex === 0) && (
              <button onClick={goToPrevPage} className="btn btn-outline">
                ← Назад
              </button>
            )}

            <button onClick={goToNextPage} className="btn">
              {currentLesson?.pages && currentPageIndex === currentLesson.pages.length - 1
                ? 'Завершить урок'
                : 'Далее →'
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}