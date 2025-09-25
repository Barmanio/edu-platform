// src/components/QuizEditorForm.jsx
import React, { useState, useEffect } from 'react';

const QuizEditorForm = ({ quiz, onSave, onCancel }) => {
  const [quizType, setQuizType] = useState(quiz.question_type || 'single');
  const [question, setQuestion] = useState(quiz.question || '');
  const [options, setOptions] = useState(
    quiz.options?.map(opt => ({ text: opt.option_text, correct: opt.is_correct })) ||
    [{ text: '', correct: false }]
  );
  const [correctAnswer, setCorrectAnswer] = useState(quiz.correct_answer || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (quiz) {
      setQuizType(quiz.question_type || 'single');
      setQuestion(quiz.question || '');
      setOptions(
        quiz.options?.map(opt => ({ text: opt.option_text, correct: opt.is_correct })) ||
        [{ text: '', correct: false }]
      );
      setCorrectAnswer(quiz.correct_answer || '');
    }
  }, [quiz]);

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
    if (field === 'correct' && quizType === 'single') {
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
    setLoading(true);

    try {
      await onSave({
        ...quiz,
        question_type: quizType,
        question,
        options: quizType !== 'text' ? options : [],
        correct_answer: quizType === 'text' ? correctAnswer : ''
      });
    } catch (error) {
      console.error('Ошибка при сохранении вопроса:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{
      padding: '1rem',
      border: '2px solid #4299e1',
      borderRadius: '8px',
      backgroundColor: '#ebf8ff',
      margin: '0.5rem 0'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h6 style={{ margin: 0, color: '#2b6cb0' }}>✏️ Редактировать вопрос</h6>
        <button
          type="button"
          onClick={onCancel}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '1.2rem',
            cursor: 'pointer',
            color: '#718096'
          }}
        >
          ×
        </button>
      </div>

      <div className="form-group" style={{ marginBottom: '1rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Тип вопроса</label>
        <select
          value={quizType}
          onChange={(e) => setQuizType(e.target.value)}
          required
          style={{
            width: '100%',
            padding: '0.75rem',
            border: '1px solid #cbd5e0',
            borderRadius: '6px',
            fontSize: '14px'
          }}
        >
          <option value="single">✅ Один верный ответ</option>
          <option value="multiple">☑️ Несколько верных ответов</option>
          <option value="text">📝 Текстовый ответ</option>
        </select>
      </div>

      <div className="form-group" style={{ marginBottom: '1rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Вопрос</label>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows="3"
          required
          style={{
            width: '100%',
            padding: '0.75rem',
            border: '1px solid #cbd5e0',
            borderRadius: '6px',
            resize: 'vertical',
            fontSize: '14px',
            lineHeight: '1.5'
          }}
          placeholder="Введите вопрос..."
        />
      </div>

      {quizType !== 'text' && (
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: '500' }}>Варианты ответов</label>
          {options.map((option, index) => (
            <div key={index} style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.75rem',
              padding: '0.75rem',
              backgroundColor: 'white',
              borderRadius: '6px',
              border: '1px solid #e2e8f0'
            }}>
              {/* Чекбокс/радиокнопка - уменьшенный размер */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '24px',
                height: '24px'
              }}>
                <input
                  type={quizType === 'single' ? 'radio' : 'checkbox'}
                  checked={option.correct}
                  onChange={(e) => updateOption(index, 'correct', e.target.checked)}
                  style={{
                    width: '18px',
                    height: '18px',
                    margin: 0,
                    cursor: 'pointer'
                  }}
                />
              </div>

              {/* Поле ввода - увеличенное */}
              <input
                type="text"
                value={option.text}
                onChange={(e) => updateOption(index, 'text', e.target.value)}
                placeholder={`Вариант ответа ${index + 1}`}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  border: '1px solid #cbd5e0',
                  borderRadius: '6px',
                  fontSize: '14px',
                  minHeight: '42px',
                  lineHeight: '1.4'
                }}
                required
              />

              {/* Кнопка удаления */}
              <button
                type="button"
                onClick={() => removeOption(index)}
                disabled={options.length <= 1}
                style={{
                  padding: '0.5rem',
                  background: options.length <= 1 ? '#e2e8f0' : '#e53e3e',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: options.length <= 1 ? 'not-allowed' : 'pointer',
                  minWidth: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '14px'
                }}
                title="Удалить вариант"
              >
                ✕
              </button>
            </div>
          ))}

          {/* Кнопка добавления варианта */}
          <button
            type="button"
            onClick={addOption}
            style={{
              padding: '0.75rem 1rem',
              background: '#48bb78',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              width: '100%',
              justifyContent: 'center'
            }}
          >
            <span>+</span>
            Добавить вариант ответа
          </button>
        </div>
      )}

      {quizType === 'text' && (
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Правильный ответ</label>
          <textarea
            value={correctAnswer}
            onChange={(e) => setCorrectAnswer(e.target.value)}
            rows="3"
            required
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #cbd5e0',
              borderRadius: '6px',
              resize: 'vertical',
              fontSize: '14px',
              lineHeight: '1.5'
            }}
            placeholder="Введите правильный ответ..."
          />
        </div>
      )}

      {/* Кнопки действий */}
      <div style={{
        display: 'flex',
        gap: '0.75rem',
        justifyContent: 'flex-end',
        marginTop: '1.5rem',
        paddingTop: '1rem',
        borderTop: '1px solid #cbd5e0'
      }}>
        <button
          type="button"
          onClick={onCancel}
          style={{
            padding: '0.75rem 1.5rem',
            background: '#a0aec0',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            minWidth: '100px'
          }}
        >
          Отмена
        </button>
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '0.75rem 1.5rem',
            background: loading ? '#cbd5e0' : '#3182ce',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            minWidth: '120px'
          }}
        >
          {loading ? 'Сохранение...' : 'Сохранить вопрос'}
        </button>
      </div>
    </form>
  );
};

export default QuizEditorForm;