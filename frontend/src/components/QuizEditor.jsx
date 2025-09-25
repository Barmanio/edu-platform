// src/components/QuizEditor.jsx
import React, { useState } from 'react';
import RichTextEditor from './RichTextEditor'; // Импортируем RichTextEditor

const QuizEditor = ({ pageId, onQuizAdded }) => {
  const [showQuizForm, setShowQuizForm] = useState(false);
  const [quizType, setQuizType] = useState('single');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState([{ text: '', correct: false }]);
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  const addOption = () => {
    setOptions([...options, { text: '', correct: false }]);
  };

  const removeOption = (index) => {
    if (options.length > 1) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index, field, value) => {
    const newOptions = [...options];
    if (field === 'is_correct' && quizType === 'single') {
      // Для одиночного выбора — только один правильный ответ
      newOptions.forEach((opt, i) => {
        opt.correct = i === index;
      });
    } else {
      newOptions[index][field] = value;
    }
    setOptions(newOptions);
  };

  const handleSubmit = async (e) => {
      e.preventDefault();

      if (!question.trim()) {
        alert('Введите вопрос');
        return;
      }

      if (quizType !== 'text') {
        const hasValidOption = options.some(opt => opt.text.trim());
        if (!hasValidOption) {
          alert('Добавьте хотя бы один вариант ответа');
          return;
        }
        const hasCorrectOption = options.some(opt => opt.correct);
        if (!hasCorrectOption) {
          alert('Укажите хотя бы один правильный вариант ответа');
          return;
        }
      } else {
        if (!correctAnswer.trim()) {
          alert('Введите правильный ответ');
          return;
        }
      }

      setLoading(true);

      try {
        const quizData = {
          page_id: pageId,
          question: question.trim(),
          type: quizType,
          options: quizType !== 'text'
            ? options.map(opt => ({
                text: opt.text,
                is_correct: opt.correct
              }))
            : [],
          correct_answer: quizType === 'text' ? correctAnswer.trim() : ''
        };

        const response = await fetch('/api/admin/add-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(quizData),
          credentials: 'include'
        });

        if (response.ok) {
          setQuestion('');
          setOptions([{ text: '', correct: false }]);
          setCorrectAnswer('');
          setShowQuizForm(false);
          onQuizAdded();
        } else {
          const data = await response.json().catch(() => ({}));
          alert(data.message || 'Не удалось добавить вопрос');
        }
      } catch (err) {
        alert('Ошибка сети. Проверьте подключение.');
      } finally {
        setLoading(false);
      }
    };

  if (!showQuizForm) {
    return (
      <button
        onClick={() => setShowQuizForm(true)}
        className="btn"
        style={{
          marginBottom: '1.2rem',
          display: 'block',
          fontWeight: '500'
        }}
      >
        ➕ Добавить вопрос теста
      </button>
    );
  }

  return (
    <div
      style={{
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '1.5rem',
        marginBottom: '1.5rem',
        backgroundColor: '#ffffff',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
        maxWidth: '800px',
        margin: '0 auto'
      }}
    >
      <h4
        style={{
          margin: '0 0 1.2rem 0',
          color: '#2d3748',
          fontSize: '1.3rem',
          fontWeight: '600',
          textAlign: 'center'
        }}
      >
        📝 Добавить вопрос теста
      </h4>

      <form onSubmit={handleSubmit}>
        {/* Тип вопроса */}
        <div
          className="form-group"
          style={{ marginBottom: '1.2rem' }}
        >
          <label
            style={{
              display: 'block',
              fontWeight: '500',
              color: 'white',
              marginBottom: '0.5rem',
              fontSize: '0.95rem'
            }}
          >
            Тип вопроса
          </label>
          <select
            value={quizType}
            onChange={(e) => {
              setQuizType(e.target.value);
              setOptions([{ text: '', correct: false }]);
              setCorrectAnswer('');
            }}
            required
            style={{
              width: '100%',
              padding: '0.7rem',
              fontSize: '1rem',
              border: '1px solid #cbd5e0',
              borderRadius: '8px',
              backgroundColor: 'white',
              outline: 'none'
            }}
          >
            <option value="single">✅ Один верный ответ</option>
            <option value="multiple">☑️ Несколько верных ответов</option>
            <option value="text">📝 Текстовый ответ</option>
          </select>
        </div>

        {/* Вопрос - ЗАМЕНЕН на RichTextEditor */}
        <div
          className="form-group"
          style={{ marginBottom: '1.2rem' }}
        >
          <label
            style={{
              display: 'block',
              fontWeight: '500',
              color: 'white',
              marginBottom: '0.5rem',
              fontSize: '0.95rem'
            }}
          >
            Вопрос
          </label>
          <RichTextEditor
            value={question}
            onChange={setQuestion}
            placeholder="Введите полный вопрос..."
          />
        </div>

        {/* Варианты ответов */}
        {quizType !== 'text' && (
          <div
            className="form-group"
            style={{ marginBottom: '1.2rem' }}
          >
            <label
              style={{
                display: 'block',
                fontWeight: '500',
                color: 'white',
                marginBottom: '0.7rem',
                fontSize: '0.95rem'
              }}
            >
              Варианты ответов
            </label>

            {options.map((option, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.8rem',
                  marginBottom: '0.7rem',
                  flexWrap: 'wrap'
                }}
              >
                <input
                  type={quizType === 'single' ? 'radio' : 'checkbox'}
                  name={quizType === 'single' ? 'correct-option' : undefined}
                  checked={option.correct}
                  onChange={(e) => updateOption(index, 'is_correct', e.target.checked)}
                  style={{ minWidth: '20px', height: '20px' }}
                />

                <input
                  type="text"
                  value={option.text}
                  onChange={(e) => updateOption(index, 'text', e.target.value)}
                  placeholder={`Введите вариант ответа ${index + 1}`}
                  style={{
                    flex: 1,
                    padding: '0.6rem 0.8rem',
                    fontSize: '1rem',
                    border: '1px solid #cbd5e0',
                    borderRadius: '6px',
                    outline: 'none',
                    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                    minWidth: '200px'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#4299e1';
                    e.target.style.boxShadow = '0 0 0 3px rgba(66, 153, 225, 0.2)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#cbd5e0';
                    e.target.style.boxShadow = 'none';
                  }}
                  required
                />

                <button
                  type="button"
                  onClick={() => removeOption(index)}
                  disabled={options.length <= 1}
                  style={{
                    padding: '0.4rem 0.6rem',
                    backgroundColor: '#e53e3e',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: options.length <= 1 ? 'not-allowed' : 'pointer',
                    fontSize: '0.9rem',
                    opacity: options.length <= 1 ? 0.5 : 1
                  }}
                >
                  ✕
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={addOption}
              style={{
                padding: '0.5rem 0.8rem',
                backgroundColor: '#48bb78',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.95rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: '500'
              }}
            >
              ➕ Добавить вариант
            </button>
          </div>
        )}

        {/* Текстовый ответ */}
        {quizType === 'text' && (
          <div
            className="form-group"
            style={{ marginBottom: '1.2rem' }}
          >
            <label
              style={{
                display: 'block',
                fontWeight: '500',
                color: 'white',
                marginBottom: '0.5rem',
                fontSize: '0.95rem'
              }}
            >
              Правильный ответ
            </label>
            <textarea
              value={correctAnswer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
              placeholder="Введите точный правильный ответ (поддерживается многострочный ввод)..."
              rows="4"
              required
              style={{
                width: '100%',
                padding: '0.7rem',
                fontSize: '1rem',
                border: '1px solid #cbd5e0',
                borderRadius: '8px',
                outline: 'none',
                resize: 'vertical',
                transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#4299e1';
                e.target.style.boxShadow = '0 0 0 3px rgba(66, 153, 225, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#cbd5e0';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>
        )}

        {/* Кнопки */}
        <div
          style={{
            display: 'flex',
            gap: '0.8rem',
            justifyContent: 'flex-end',
            marginTop: '1.5rem',
            flexWrap: 'wrap'
          }}
        >
          <button
            type="button"
            onClick={() => setShowQuizForm(false)}
            style={{
              padding: '0.6rem 1rem',
              backgroundColor: '#718096',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '0.95rem',
              fontWeight: '500'
            }}
          >
            Отмена
          </button>

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '0.6rem 1.2rem',
              backgroundColor: loading ? '#a0aec0' : '#3182ce',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '0.95rem',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            {loading ? 'Добавление...' : '✅ Добавить вопрос'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default QuizEditor;