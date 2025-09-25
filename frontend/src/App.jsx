// src/App.jsx
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';

// Страницы
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Task from './pages/Task';
import AddTask from './pages/AddTask';
import EditTask from './pages/EditTask';
import Profile from './pages/Profile';
import AdminCourses from './pages/AdminCourses';
import EditCoursePage from './pages/EditCoursePage';
import CoursePage from './pages/CoursePage';
import AdminStats from './pages/AdminStats';
import CreateCoursePage from './pages/CreateCoursePage';
import ManageTasks from './pages/ManageTasks';

// ✅ AppContent — централизованное управление состоянием и навигацией
function AppContent() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const navigate = useNavigate();

  // Проверка авторизации при загрузке
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/profile', {
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          setUser({
            username: data.user.username,
            is_admin: Boolean(data.user.is_admin),
          });
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Ошибка проверки авторизации:', err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Закрытие выпадающего меню при клике вне его
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.admin-dropdown')) {
        setIsAdminOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    navigate('/');
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.warn('Ошибка при выходе:', err);
    } finally {
      setUser(null);
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#f5f7fa',
        gap: '1rem',
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '4px solid #dbeafe',
          borderLeft: '4px solid #3182ce',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }}></div>
        <p style={{ color: '#4a5568', fontSize: '1.1rem' }}>Загрузка профиля...</p>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Шапка */}
      <header className="nav">
        <div className="container" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <a href="/" className="nav-logo"> <strong>DutyPanel Education</strong></a>

          <div className="nav-links">
            {user ? (
              <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                {/* Админ-меню (выпадающее) */}
                {user.is_admin && (
                  <div className="admin-dropdown" style={{
                    position: 'relative',
                    display: 'inline-block',
                  }}>
                    <button
                      onClick={() => setIsAdminOpen(!isAdminOpen)}
                      className="btn btn-outline"
                      style={{
                        fontSize: '0.9rem',
                        padding: '0.4rem 0.8rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      Управление
                    </button>

                    {isAdminOpen && (
                      <div style={{
                        position: 'absolute',
                        top: '100%',
                        right: 0,
                        width: '200px',
                        backgroundColor: 'white',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                        overflow: 'hidden',
                        marginTop: '0.5rem',
                        opacity: 1,
                        visibility: 'visible',
                        transform: 'translateY(0)',
                        transition: 'all 0.2s ease',
                        zIndex: 1000,
                      }}>
                        {[
                          { path: '/admin/courses', label: '📘 Управление курсами' },
                          { path: '/admin/tasks', label: '📋 Управление задачами' },
                          { path: '/add-task', label: '➕ Добавить задачу' },
                          { path: '/admin/stats', label: '📊 Статистика учеников' },
                        ].map((item) => (
                          <button
                            key={item.path}
                            onClick={() => {
                              navigate(item.path);
                              setIsAdminOpen(false);
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '0.75rem 1rem',
                              border: 'none',
                              background: 'none',
                              color: '#2d3748',
                              fontSize: '0.95rem',
                              cursor: 'pointer',
                              transition: 'background 0.2s',
                            }}
                            onMouseDown={(e) => e.preventDefault()} // Чтобы кнопка не теряла фокус при клике
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Профиль и выход */}
                <button
                  onClick={() => navigate('/profile')}
                  className="btn"
                  style={{ fontSize: '0.9rem', padding: '0.4rem 0.8rem' }}
                >
                  👤 {user.username}
                </button>
                <button
                  onClick={handleLogout}
                  className="btn btn-danger"
                  style={{ fontSize: '0.9rem', padding: '0.4rem 0.8rem' }}
                >
                  🔐 Выйти
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '0.8rem' }}>
                <button onClick={() => navigate('/login')} className="btn">Войти</button>
                <button onClick={() => navigate('/register')} className="btn btn-outline">Регистрация</button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Основное содержимое */}
      <main className="container" style={{ marginTop: '2rem', marginBottom: '3rem' }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={handleLogin} />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <Register onLogin={handleLogin} />} />
          <Route path="/admin/course/create" element={user?.is_admin ? <CreateCoursePage /> : <Navigate to="/" />} />
          <Route path="/task/:taskId" element={<Task />} />
          <Route path="/add-task" element={user?.is_admin ? <AddTask /> : <Navigate to="/" />} />
          <Route path="/edit-task/:id" element={user?.is_admin ? <EditTask /> : <Navigate to="/" />} />
          <Route path="/profile" element={user ? <Profile /> : <Navigate to="/login" />} />
          <Route path="/admin/courses" element={user?.is_admin ? <AdminCourses /> : <Navigate to="/" />} />
          <Route path="/admin/course/:courseId/edit" element={user?.is_admin ? <EditCoursePage /> : <Navigate to="/" />} />
          <Route path="/course/:courseId" element={user ? <CoursePage /> : <Navigate to="/login" />} />
          <Route path="/admin/stats" element={user?.is_admin ? <AdminStats /> : <Navigate to="/" />} />
          <Route path="/admin/tasks" element={user?.is_admin ? <ManageTasks /> : <Navigate to="/" />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>

      {/* Футер */}
      <footer className="footer">
        <div className="container">
          <p>© 2025 DutyPanel Education💡</p>
        </div>
      </footer>
    </div>
  );
}

// ✅ Обёртка в BrowserRouter
export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
