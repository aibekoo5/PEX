import React, { useState } from 'react';
import styles from './CreateStock.module.css';

const API = process.env.REACT_APP_API_URL || '/api';

export default function CreateStock({ token, onCreated, onCancel }) {
  const [form, setForm] = useState({ ticker: '', name: '', price: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API}/stocks/create`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, price: parseFloat(form.price) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onCreated(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h2 className={styles.title}>Issue your stock</h2>
        <p className={styles.sub}>You can only create one stock. Choose your ticker wisely.</p>

        <form onSubmit={submit} className={styles.form}>
          <div className={styles.field}>
            <label>Ticker symbol (1–6 letters)</label>
            <div className={styles.tickerInput}>
              <span className={styles.dollar}>$</span>
              <input
                value={form.ticker}
                onChange={e => set('ticker', e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                placeholder="DEV"
                maxLength={6}
                required
              />
            </div>
          </div>
          <div className={styles.field}>
            <label>Company name</label>
            <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Dev Corp" required />
          </div>
          <div className={styles.field}>
            <label>Initial price ($)</label>
            <input type="number" step="0.01" min="0.01" value={form.price} onChange={e => set('price', e.target.value)} placeholder="100.00" required />
          </div>
          {error && <div className={styles.error}>{error}</div>}
          <div className={styles.buttons}>
            <button type="button" className={styles.cancel} onClick={onCancel}>Cancel</button>
            <button type="submit" className={styles.submit} disabled={loading}>
              {loading ? 'Creating…' : 'Issue stock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
