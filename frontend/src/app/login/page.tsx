'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const { user, login, loading: authLoading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      router.push('/dashboard');
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = async (roleEmail: string, rolePass: string) => {
    setEmail(roleEmail);
    setPassword(rolePass);
    setError('');
    setLoading(true);
    try {
      await login(roleEmail, rolePass);
    } catch (err: any) {
      setError(err?.message || 'Login failed.');
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      padding: '24px',
      background: 'radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.05) 0%, rgba(236, 72, 153, 0.05) 90.2%)'
    }}>
      <div className="glass-panel fade-in" style={{
        maxWidth: '450px',
        width: '100%',
        padding: '40px',
        backgroundColor: 'var(--bg-secondary)',
        boxShadow: 'var(--shadow-lg)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 className="brand" style={{ fontSize: '2.25rem', marginBottom: '8px' }}>ACADEMIC PORTAL</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Assignment & Submission Management System
          </p>
        </div>

        {error && (
          <div style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger)',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '0.9rem',
            fontWeight: 500,
            borderLeft: '4px solid var(--danger)'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="name@school.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading || authLoading}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading || authLoading}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: '1rem' }}
            disabled={loading || authLoading}
          >
            {loading ? <span className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }}></span> : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center' }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Don't have an account? </span>
          <Link href="/register" style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.9rem' }}>
            Register here
          </Link>
        </div>

        <div style={{
          marginTop: '32px',
          paddingTop: '24px',
          borderTop: '1px solid var(--border-color)'
        }}>
          <p style={{
            color: 'var(--text-secondary)',
            fontWeight: 600,
            fontSize: '0.85rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            marginBottom: '16px',
            textAlign: 'center'
          }}>
            Demo Accounts (Click to login)
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={() => handleQuickFill('admin@portal.com', 'Admin@123')}
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '10px 16px', fontSize: '0.85rem' }}
              disabled={loading || authLoading}
            >
              <span>🔑 Admin Portal</span>
              <span className="badge badge-admin">Admin</span>
            </button>
            <button
              onClick={() => handleQuickFill('teacher@portal.com', 'Teacher@123')}
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '10px 16px', fontSize: '0.85rem' }}
              disabled={loading || authLoading}
            >
              <span>📝 Teacher Portal</span>
              <span className="badge badge-teacher">Teacher</span>
            </button>
            <button
              onClick={() => handleQuickFill('student@portal.com', 'Student@123')}
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between', padding: '10px 16px', fontSize: '0.85rem' }}
              disabled={loading || authLoading}
            >
              <span>🎓 Student Portal</span>
              <span className="badge badge-student">Student</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
