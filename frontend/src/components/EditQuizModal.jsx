// src/components/EditQuizModal.jsx
import React, { useState, useEffect } from 'react';

const EditQuizModal = ({ quiz, onSave, onClose }) => {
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
    setLoading(true);

    try {
      await onSave({
        ...quiz,
        question_type: quizType,
        question,
        options: quizType !== 'text' ? options : [],
        correct_answer: quizType === 'text' ? correctAnswer : ''
      });
      onClose();
    } catch (error) {
      console.error('Ошибка при сохранении вопроса:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'white',
        padding: '2rem',
        borderRadius: '12px',
        maxWidth: '600px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
      }}>
        <h3 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>✏️ Редактировать вопрос</h3>

        <form onSubmit={handleSubmit}>
          {/* Тип вопроса */}
          <div className="form-group">
            <label>Тип вопроса</label>
            <select
              value={quizType}
              onChange={(e) => setQuizType(e.target.value)}
              required
            >
              <option value="single">✅ Один верный ответ</option>
              <option value="multiple">☑️ Несколько верных ответов</option>
              <option value="text">📝 Текстовый ответ</option>
            </select>
          </div>

          {/* Вопрос */}
          <div className="form-group">
            <label>Вопрос</label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Введите вопрос..."
              rows="3"
              required
              style={{ width: '100%' }}
            />
          </div>

          {/* Варианты ответов */}
          {quizType !== 'text' && (
            <div className="form-group">
              <label>Варианты ответов</label>
              {options.map((option, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input
                    type={quizType === 'single' ? 'radio' : 'checkbox'}
                    checked={option.correct}
                    onChange={(e) => updateOption(index, 'correct', e.target.checked)}
                  />
                  <input
                    type="text"
                    value={option.text}
                    onChange={(e) => updateOption(index, 'text', e.target.value)}
                    placeholder={`Вариант ${index + 1}`}
                    style={{ flex: 1 }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    disabled={options.length <= 1}
                    style={{ padding: '0.25rem 0.5rem' }}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button type="button" onClick={addOption} style={{ marginTop: '0.5rem' }}>
                ➕ Добавить вариант
              </button>
            </div>
          )}

          {/* Текстовый ответ */}
          {quizType === 'text' && (
            <div className="form-group">
              <label>Правильный ответ</label>
              <textarea
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                placeholder="Введите правильный ответ..."
                rows="3"
                required
                style={{ width: '100%' }}
              />
            </div>
          )}

          {/* Кнопки */}
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
            <button type="button" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" disabled={loading}>
              {loading ? 'Сохранение...' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditQuizModal;