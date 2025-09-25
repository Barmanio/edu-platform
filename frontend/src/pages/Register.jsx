// src/pages/Register.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Register() {
 const navigate = useNavigate();
 const [username, setUsername] = useState('');
 const [password, setPassword] = useState('');
 const [confirmPassword, setConfirmPassword]= useState('');
 const [error, setError] = useState('');
 const [success, setSuccess] = useState('');
 const [loading, setLoading] = useState(false);

 const passwordsMatch = password && confirmPassword ? password === confirmPassword : null;
 const passwordValid = passwordsMatch === true;

 const handleSubmit = async (e) => {
 e.preventDefault();
 setError('');
 setSuccess('');
 setLoading(true);

 // Валидация
 if (username.trim().length < 3 || username.trim().length > 30) {
 setError('Логин должен быть от 3 до 30 символов.');
 setLoading(false);
 return;
 }

 if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) {
 setError('Логин может содержать только буквы, цифры и символ подчёркивания.');
 setLoading(false);
 return;
 }

 if (password.length < 6) {
 setError('Пароль должен быть не короче 6 символов.');
 setLoading(false);
 return;
 }

 if (!passwordValid) {
 setError('Пароли не совпадают.');
 setLoading(false);
 return;
 }

 try {
 const formData = new FormData();
 formData.append('username', username.trim());
 formData.append('password', password);
 formData.append('confirm_password', confirmPassword);

 const response = await fetch('/api/register', {
 method: 'POST',
 body: formData,
 credentials: 'include',
 });

 const contentType = response.headers.get('content-type');
 let data;

 if (contentType && contentType.includes('application/json')) {
 data = await response.json();
 } else {
 const text = await response.text();
 if (response.status === 201) {
 setSuccess('✅ Регистрация успешна. Переходим к входу...');
 setTimeout(() => navigate('/login'), 2000);
 return;
 }
 // Обработка текстовых ошибок
 if (text.includes('не совпадают')) {
 setError('Пароли не совпадают.');
 } else if (text.includes('символов') || text.includes('Логин')) {
 setError('Логин: от 3 до 30 символов, только буквы, цифры и _.');
 } else if (text.includes('уже существует')) {
 setError('Пользователь с таким логином уже существует.');
 } else {
 setError('Ошибка регистрации. Попробуйте позже.');
 }
 return;
 }

 if (response.status === 201) {
 setSuccess('✅ Регистрация успешна. Переходим к входу...');
 setTimeout(() => navigate('/login'), 2000);
 } else {
 setError(data.error || 'Ошибка регистрации.');
 }
 } catch (err) {
 setError('Ошибка соединения с сервером. Проверьте интернет.');
 } finally {
 setLoading(false);
 }
 };

 return (
 <div className="container">
 <div className="card" style={{ maxWidth: '500px', margin: '2rem auto', padding: '2rem' }}>
 <h1 style={{ textAlign: 'center', marginBottom: '1.5rem', color: '#2c5282' }}>
 🆕 Регистрация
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

 {success && (
 <div
 style={{
 backgroundColor: '#f0fff4',
 color: '#2f855a',
 padding: '0.75rem',
 borderRadius: '8px',
 border: '1px solid #9ae6b4',
 marginBottom: '1rem',
 textAlign: 'center',
 fontSize: '0.95rem',
 }}
 >
 {success}
 </div>
 )}

 <form onSubmit={handleSubmit}>
 <div className="form-group">
 <label htmlFor="username">Имя пользователя</label>
 <input
 id="username"
 type="text"
 value={username}
 onChange={(e) => setUsername(e.target.value)}
 required
 minLength="3"
 maxLength="30"
 placeholder="от 3 до 30 символов"
 autoComplete="username"
 disabled={loading}
 />
 </div>

 <div className="form-group">
 <label htmlFor="password">Пароль</label>
 <input
 id="password"
 type="password"
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 required
 minLength="6"
 maxLength="100"
 placeholder="минимум 6 символов"
 autoComplete="new-password"
 disabled={loading}
 />
 </div>

 <div className="form-group">
 <label htmlFor="confirm_password">Подтвердите пароль</label>
 <input
 id="confirm_password"
 type="password"
 value={confirmPassword}
 onChange={(e) => setConfirmPassword(e.target.value)}
 required
 placeholder="повторите пароль"
 autoComplete="new-password"
 disabled={loading}
 />
 </div>

 {/* Статус совпадения паролей */}
 {password || confirmPassword ? (
 <div
 style={{
 padding: '0.5rem 0.75rem',
 borderRadius: '6px',
 fontSize: '0.9rem',
 marginBottom: '1rem',
 backgroundColor: passwordsMatch === true ? '#f0fff4' : passwordsMatch === false ? '#fff5f5' : 'transparent',
 border: passwordsMatch === true
 ? '1px solid #9ae6b4'
 : passwordsMatch === false
 ? '1px solid #feb2b2'
 : '1px solid #cbd5e0',
 color: passwordsMatch === true ? '#2f855a' : passwordsMatch === false ? '#c53030' : '#4a5568',
 }}
 >
 {passwordsMatch === true && '✅ Пароли совпадают'}
 {passwordsMatch === false && '❌ Пароли не совпадают'}
 </div>
 ) : null}

 <button
 type="submit"
 disabled={loading}
 className="btn"
 style={{
 width: '100%',
 padding: '0.75rem',
 fontSize: '1rem',
 fontWeight: '600',
 }}
 >
 {loading ? 'Регистрация...' : 'Зарегистрироваться'}
 </button>
 </form>

 <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.95rem', color: '#4a5568' }}>
 Уже есть аккаунт?{' '}
 <a
 href="/login"
 style={{
 color: '#3182ce',
 fontWeight: '500',
 textDecoration: 'none',
 }}
 onMouseOver={(e) => (e.target.style.textDecoration = 'underline')}
 onMouseOut={(e) => (e.target.style.textDecoration = 'none')}
 >
 ← Войти
 </a>
 </div>
 </div>
 </div>
 );
}
