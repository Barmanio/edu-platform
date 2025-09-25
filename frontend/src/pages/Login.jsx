// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login({ onLogin }) {
 const navigate = useNavigate();
 const [username, setUsername] = useState('');
 const [password, setPassword] = useState('');
 const [error, setError] = useState('');
 const [loading, setLoading] = useState(false);

 const handleSubmit = async (e) => {
 e.preventDefault();
 setError('');
 setLoading(true);

 try {
 const formData = new FormData();
 formData.append('username', username.trim());
 formData.append('password', password);

 const response = await fetch('/api/login', {
 method: 'POST',
 body: formData,
 credentials: 'include',
 });

 const data = await response.json();

 if (data.success) {
 onLogin({
 username: data.username,
 is_admin: data.is_admin || false,
 });
 navigate('/', { replace: true });
 } else {
 setError(data.error || 'Неверный логин или пароль');
 }
 } catch (err) {
 setError('Ошибка соединения с сервером. Попробуйте позже.');
 } finally {
 setLoading(false);
 }
 };

 return (
 <div className="container">
 <div className="card" style={{ maxWidth: '400px', margin: '2rem auto', padding: '2rem' }}>
 <h1 style={{ textAlign: 'center', color: '#2b6cb0', marginBottom: '1.5rem' }}>
 🔐 Вход в систему
 </h1>

 {error && (
 <div
 style={{
 backgroundColor: '#fff5f5',
 color: '#c53030',
 padding: '0.75rem',
 borderRadius: '8px',
 border: '1px solid #feb2b2',
 marginBottom: '1rem',
 textAlign: 'center',
 fontSize: '0.95rem',
 }}
 >
 ❌ {error}
 </div>
 )}

 <form onSubmit={handleSubmit}>
 <div style={{ marginBottom: '1.25rem' }}>
 <label
 htmlFor="username"
 style={{
 display: 'block',
 fontWeight: '600',
 color: '#2d3748',
 marginBottom: '0.5rem',
 fontSize: '0.95rem',
 }}
 >
 Имя пользователя
 </label>
 <input
 id="username"
 type="text"
 value={username}
 onChange={(e) => setUsername(e.target.value)}
 required
 maxLength="50"
 placeholder="Введите логин"
 disabled={loading}
 style={{
 width: '100%',
 padding: '0.75rem',
 borderRadius: '8px',
 border: '1px solid #e2e8f0',
 fontSize: '1rem',
 backgroundColor: loading ? '#f7fafc' : 'white',
 transition: 'border-color 0.2s',
 }}
 onFocus={(e) => (e.target.style.borderColor = '#63b3ed')}
 onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
 />
 </div>

 <div style={{ marginBottom: '1.5rem' }}>
 <label
 htmlFor="password"
 style={{
 display: 'block',
 fontWeight: '600',
 color: '#2d3748',
 marginBottom: '0.5rem',
 fontSize: '0.95rem',
 }}
 >
 Пароль
 </label>
 <input
 id="password"
 type="password"
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 required
 maxLength="100"
 placeholder="Введите пароль"
 disabled={loading}
 style={{
 width: '100%',
 padding: '0.75rem',
 borderRadius: '8px',
 border: '1px solid #e2e8f0',
 fontSize: '1rem',
 backgroundColor: loading ? '#f7fafc' : 'white',
 transition: 'border-color 0.2s',
 }}
 onFocus={(e) => (e.target.style.borderColor = '#63b3ed')}
 onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
 />
 </div>

 <button
 type="submit"
 disabled={loading}
 style={{
 width: '100%',
 padding: '0.75rem',
 backgroundColor: loading ? '#a0aec0' : '#2b6cb0',
 color: 'white',
 border: 'none',
 borderRadius: '8px',
 fontSize: '1rem',
 fontWeight: '600',
 cursor: loading ? 'not-allowed' : 'pointer',
 transition: 'background-color 0.2s',
 }}
 onMouseOver={(e) => !loading && (e.target.style.backgroundColor = '#2c5282')}
 onMouseOut={(e) => !loading && (e.target.style.backgroundColor = '#2b6cb0')}
 >
 {loading ? (
 <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
 ⏳ Входим...
 </span>
 ) : (
 'Войти'
 )}
 </button>
 </form>

 <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.95rem', color: '#4a5568' }}>
 <a
 href="/register"
 style={{
 color: '#3182ce',
 textDecoration: 'none',
 fontWeight: '500',
 }}
 onMouseOver={(e) => (e.target.style.textDecoration = 'underline')}
 onMouseOut={(e) => (e.target.style.textDecoration = 'none')}
 >
 ➕ Нет аккаунта? Зарегистрироваться
 </a>
 </div>
 </div>
 </div>
 );
}
