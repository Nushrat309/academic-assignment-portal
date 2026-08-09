'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  if (!user) return null;

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'Admin': return <span className="badge badge-admin">Admin</span>;
      case 'Teacher': return <span className="badge badge-teacher">Teacher</span>;
      case 'Student': return <span className="badge badge-student">Student</span>;
      default: return null;
    }
  };

  return (
    <header className="navbar">
      <div className="container navbar-container">
        <div className="brand">ACADEMIC PORTAL</div>
        <div className="nav-links">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontWeight: 500, fontSize: '0.95rem' }}>{user.name}</span>
            {getRoleBadge(user.role)}
          </div>
          
          <button 
            onClick={toggleTheme} 
            className="theme-toggle-btn"
            title="Toggle theme"
            style={{ fontSize: '1.1rem' }}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>

          <button 
            onClick={logout} 
            className="btn btn-secondary"
            style={{ padding: '6px 14px', fontSize: '0.85rem' }}
          >
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
