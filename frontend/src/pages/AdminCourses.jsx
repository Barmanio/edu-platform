// src/pages/AdminCourses.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AdminCourses() {
 const navigate = useNavigate();
 const [courses, setCourses] = useState([]);
 const [error, setError] = useState('');

 useEffect(() => {
 const fetchCourses = async () => {
 try {
 // ✅ Исправлено: /api/courses, а не /api/course/all
 const response = await fetch('/api/courses', {
 credentials: 'include',
 });
 if (response.ok) {
 const data = await response.json();
 setCourses(data.courses || []);
 } else {
 setError('Не удалось загрузить курсы');
 }
 } catch (err) {
 setError('Ошибка сети');
 }
 };
 fetchCourses();
 }, []);

 return (
 <div className="container">
 <div className="card">
 <h1>📚 Управление курсами</h1>

 {error && (
 <div
 style={{
 backgroundColor: '#fff5f5',
 color: '#c53030',
 padding: '0.75rem 1rem',
 borderRadius: '8px',
 border: '1px solid #feb2b2',
 marginBottom: '1rem',
 fontSize: '0.95rem',
 }}
 >
 ❌ {error}
 </div>
 )}

 <button
 onClick={() => navigate('/admin/course/create')}
 className="btn"
 style={{ marginBottom: '1.5rem' }}
 >
 ➕ Создать курс
 </button>

 <div
 style={{
 display: 'grid',
 gap: '1.2rem',
 gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
 }}
 >
 {courses.length === 0 ? (
 <p style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#718096', fontStyle: 'italic' }}>
 Пока нет курсов. Создайте первый!
 </p>
 ) : (
 courses.map((course) => (
 <div
 key={course.id}
 style={{
 border: '1px solid #e2e8f0',
 borderRadius: '12px',
 padding: '1.2rem',
 backgroundColor: '#ffffff',
 boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
 transition: 'transform 0.2s ease, box-shadow 0.2s ease',
 }}
 onMouseOver={(e) => {
 e.currentTarget.style.transform = 'translateY(-2px)';
 e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
 }}
 onMouseOut={(e) => {
 e.currentTarget.style.transform = '';
 e.currentTarget.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.05)';
 }}
 >
 <h3 style={{ margin: '0 0 0.5rem 0', color: '#2d3748', fontSize: '1.3rem' }}>
 {course.title}
 </h3>
 <p style={{ color: '#4a5568', lineHeight: '1.6', marginBottom: '1rem' }}>
 {course.description || 'Описание отсутствует.'}
 </p>
 <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
 <button
 onClick={() => navigate(`/admin/course/${course.id}/edit`)}
 className="btn btn-outline"
 style={{ fontSize: '0.9rem', padding: '0.4rem 0.8rem' }}
 >
 ✏️ Редактировать
 </button>
 <button
 onClick={() => navigate(`/course/${course.id}`)}
 className="btn"
 style={{ fontSize: '0.9rem', padding: '0.4rem 0.8rem' }}
 >
 👁️ Посмотреть
 </button>
 </div>
 </div>
 ))
 )}
 </div>
 </div>
 </div>
 );
}
