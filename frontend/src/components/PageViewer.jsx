// src/components/PageViewer.jsx
import React, { useState, useEffect, useCallback } from 'react';
import TaskEmbedded from './TaskEmbedded';

const PageViewer = ({ page, onBack, onComplete, onTestComplete, onTaskComplete }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [userAnswers, setUserAnswers] = useState({});
  const [quizResults, setQuizResults] = useState(null);
  const [isRetaking, setIsRetaking] = useState(false);
  const [taskData, setTaskData] = useState(null);

  // Функция для безопасного отображения HTML
  const createMarkup = (htmlContent) => {
    return { __html: htmlContent };
  };

  const fetchQuizzes = useCallback(async () => {
    try {
      const response = await fetch(`/api/user/quiz/${page.id}`);
      const data = await response.json();
      const quizData = data.questions || data.quizzes || [];
      if (Array.isArray(quizData)) {
        setQuizzes(quizData);
      } else {
        console.error('Неверный формат данных теста:', data);
        setQuizzes([]);
      }
    } catch (error) {
      console.error('Ошибка загрузки тестов:', error);
      setQuizzes([]);
    }
  }, [page.id]);

  const loadQuizResult = useCallback(async () => {
    try {
      const response = await fetch(`/api/user/quiz-result/${page.id}`, {
        credentials: 'include',
      });
      if (response.ok) {
        const result = await response.json();
        setQuizResults(result);
        if (result.passed && onComplete) {
          onComplete();
        }
      } else {
        setQuizResults(null);
      }
    } catch (err) {
      console.warn('Не удалось загрузить результат теста');
      setQuizResults(null);
    }
  }, [page.id, onComplete]);

  const fetchTask = useCallback(async () => {
    if (page.type === 'task' && page.task_id) {
      try {
        const response = await fetch(`/api/task/${page.task_id}`, {
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          setTaskData(data.task);
        } else {
          console.error('Ошибка загрузки задачи');
          setTaskData(null);
        }
      } catch (error) {
        console.error('Ошибка загрузки задачи:', error);
        setTaskData(null);
      }
    }
  }, [page.type, page.task_id]);

  useEffect(() => {
    setQuizResults(null);
    setUserAnswers({});
    setQuizzes([]);
    setIsRetaking(false);
    setTaskData(null);

    if (page.type === 'test') {
      fetchQuizzes();
      loadQuizResult();
    } else if (page.type === 'task') {
      fetchTask();
    }
  }, [page.id, page.type, page.task_id, fetchQuizzes, loadQuizResult, fetchTask]);

  const handleAnswerChange = (quizId, answer) => {
    setUserAnswers((prev) => ({
      ...prev,
      [quizId]: answer,
    }));
  };

  const handleSubmitQuiz = async () => {
    const unanswered = quizzes.filter((quiz) => !userAnswers[quiz.id]);
    if (unanswered.length > 0) {
      alert('Пожалуйста, ответьте на все вопросы');
      return;
    }

    if (quizResults && !isRetaking) {
      alert('Тест уже пройден. Нажмите "Перепройти", чтобы начать заново.');
      return;
    }

    try {
      const response = await fetch('/api/check-quiz-answers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          page_id: page.id,
          answers: userAnswers,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setQuizResults(data);
        setIsRetaking(false);
        if (data.passed) {
          if (onComplete) onComplete();
          if (onTestComplete) onTestComplete(page.id, data);
        }
      } else {
        console.error('Ошибка проверки теста:', data.error);
      }
    } catch (error) {
      console.error('Ошибка отправки ответов:', error);
    }
  };

  const handleRetake = () => {
    setIsRetaking(true);
    setQuizResults(null);
    setUserAnswers({});
  };

  const renderQuiz = (quiz) => {
    switch (quiz.question_type) {
      case 'single':
        return (
          <div key={quiz.id} className="quiz-item" style={{ marginBottom: '1.5rem', padding: '1rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
            <h4 style={{ marginBottom: '1rem', lineHeight: '1.5' }}>
              <div dangerouslySetInnerHTML={createMarkup(quiz.question)} />
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {quiz.options?.map((option) => (
                <label key={option.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name={`quiz-${quiz.id}`}
                    value={option.id}
                    onChange={(e) => handleAnswerChange(quiz.id, [e.target.value])}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <span dangerouslySetInnerHTML={createMarkup(option.option_text)} />
                </label>
              ))}
            </div>
          </div>
        );

      case 'multiple':
        return (
          <div key={quiz.id} className="quiz-item" style={{ marginBottom: '1.5rem', padding: '1rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
            <h4 style={{ marginBottom: '1rem', lineHeight: '1.5' }}>
              <div dangerouslySetInnerHTML={createMarkup(quiz.question)} />
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {quiz.options?.map((option) => (
                <label key={option.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    value={option.id}
                    onChange={(e) => {
                      const currentAnswers = userAnswers[quiz.id] || [];
                      const newAnswers = e.target.checked
                        ? [...currentAnswers, e.target.value]
                        : currentAnswers.filter((id) => id !== e.target.value);
                      handleAnswerChange(quiz.id, newAnswers);
                    }}
                    style={{ width: '18px', height: '18px' }}
                  />
                  <span dangerouslySetInnerHTML={createMarkup(option.option_text)} />
                </label>
              ))}
            </div>
          </div>
        );

      case 'text':
        return (
          <div key={quiz.id} className="quiz-item" style={{ marginBottom: '1.5rem', padding: '1rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
            <h4 style={{ marginBottom: '1rem', lineHeight: '1.5' }}>
              <div dangerouslySetInnerHTML={createMarkup(quiz.question)} />
            </h4>
            <textarea
              style={{
                width: '100%',
                minHeight: '100px',
                padding: '0.75rem',
                border: '1px solid #cbd5e0',
                borderRadius: '6px',
                fontSize: '1rem',
                resize: 'vertical'
              }}
              placeholder="Введите ваш ответ..."
              onChange={(e) => handleAnswerChange(quiz.id, e.target.value)}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="page-viewer" style={{ maxWidth: '1100px', margin: '0 auto', padding: '1rem' }}>
      <h2 style={{ marginBottom: '1.5rem', color: '#2b6cb0' }}>{page.title || 'Страница урока'}</h2>

      {page.content && (
        <div
          className="page-content"
          dangerouslySetInnerHTML={{ __html: page.content }}
          style={{ marginBottom: '2rem' }}
        />
      )}

      {/* Отображение тестов */}
      {page.type === 'test' && (
        <div className="quiz-section" style={{ marginTop: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Тест
            {quizResults && (
              <span style={{ fontSize: '1rem' }}>
                {quizResults.passed ? '✅' : '❌'}
              </span>
            )}
          </h3>

          {/* Кнопка перепрохождения */}
          {quizResults && !isRetaking && (
            <button
              onClick={handleRetake}
              className="btn btn-outline"
              style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}
            >
              Перепройти тест
            </button>
          )}

          {/* Форма теста */}
          {(!quizResults || isRetaking) && (
            <>
              {quizzes.length === 0 ? (
                <p>Тесты загружаются...</p>
              ) : (
                <>
                  {quizzes.map(renderQuiz)}
                  <button
                    onClick={handleSubmitQuiz}
                    className="btn"
                    style={{ marginTop: '1rem', padding: '0.75rem 1.5rem', fontSize: '1rem' }}
                  >
                    {isRetaking ? 'Отправить снова' : 'Проверить ответы'}
                  </button>
                </>
              )}
            </>
          )}

          {/* Результаты */}
          {quizResults && !isRetaking && (
            <div
              style={{
                marginTop: '1.5rem',
                padding: '1.5rem',
                border: '1px solid #ccc',
                backgroundColor: quizResults.passed ? '#f0fff4' : '#fff5f5',
                borderColor: quizResults.passed ? '#9ae6b4' : '#feb2b2',
                borderRadius: '8px',
              }}
            >
              <h4 style={{ margin: '0 0 1rem 0', color: quizResults.passed ? '#2f855a' : '#c53030' }}>
                Результаты теста:
              </h4>
              <p style={{ margin: '0.5rem 0' }}>
                Правильных ответов: <strong>{quizResults.correct}</strong> из <strong>{quizResults.total}</strong>
              </p>
              <p style={{ margin: '0.5rem 0' }}>
                <strong style={{ color: quizResults.passed ? '#2f855a' : '#c53030' }}>
                  Статус: {quizResults.passed ? '✅ ПРОЙДЕНО' : '❌ НЕ ПРОЙДЕНО'}
                </strong>
              </p>
              {!quizResults.passed && (
                <button
                  onClick={handleRetake}
                  className="btn btn-outline"
                  style={{ marginTop: '1rem', fontSize: '0.9rem' }}
                >
                  Попробовать ещё раз
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Отображение задачи */}
      {page.type === 'task' && page.task_id && (
        <div style={{ marginTop: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', color: '#2b6cb0' }}>
            Задача: {page.task_title || (taskData ? taskData.title : 'Загрузка...')}
          </h3>
          {taskData ? (
            <TaskEmbedded
              task_id={page.task_id}
              onComplete={() => {
                if (onComplete) onComplete();
                if (onTaskComplete) onTaskComplete(page.task_id);
              }}
            />
          ) : (
            <p>Загрузка задачи...</p>
          )}
        </div>
      )}
    </div>
  );
};

export default PageViewer;