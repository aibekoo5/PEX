import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './AuthPage.module.css';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form.username, form.email, form.password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <span className={styles.dot} />
          PEX
        </div>
        <p className={styles.tagline}>Personal Exchange — trade yourself</p>

        <div className={styles.tabs}>
          <button className={mode === 'login' ? styles.activeTab : styles.tab} onClick={() => setMode('login')}>Sign in</button>
          <button className={mode === 'register' ? styles.activeTab : styles.tab} onClick={() => setMode('register')}>Register</button>
        </div>

        <form onSubmit={submit} className={styles.form}>
          {mode === 'register' && (
            <div className={styles.field}>
              <label>Username</label>
              <input value={form.username} onChange={e => set('username', e.target.value)} placeholder="yourname" required />
            </div>
          )}
          <div className={styles.field}>
            <label>Email</label>
            <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="you@example.com" required />
          </div>
          <div className={styles.field}>
            <label>Password</label>
            <input type="password" value={form.password} onChange={e => set('password', e.target.value)} placeholder="••••••••" required />
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <button type="submit" className={styles.submit} disabled={loading}>
            {loading ? 'Loading...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        {mode === 'register' && (
          <p className={styles.hint}>You start with <strong>$10,000</strong> and can issue one stock ticker.</p>
        )}
      </div>
    </div>
  );
}
