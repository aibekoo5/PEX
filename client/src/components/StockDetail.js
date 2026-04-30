import React, { useState } from 'react';
import styles from './StockDetail.module.css';

export default function StockDetail({
  stock, livePrice, holding, isOwner, walletBalance, onBuy, onSell, onUpdatePrice
}) {
  const [qty, setQty] = useState(1);
  const [newPrice, setNewPrice] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const flash = (ok, text) => {
    if (ok) { setMsg(text); setErr(''); }
    else { setErr(text); setMsg(''); }
    setTimeout(() => { setMsg(''); setErr(''); }, 3000);
  };

  const handleBuy = async () => {
    if (!qty || qty < 1) return;
    setLoading(true);
    try {
      const data = await onBuy(stock.ticker, parseInt(qty));
      flash(true, data.message);
    } catch (e) { flash(false, e.message); }
    finally { setLoading(false); }
  };

  const handleSell = async () => {
    if (!qty || qty < 1) return;
    setLoading(true);
    try {
      const data = await onSell(stock.ticker, parseInt(qty));
      flash(true, data.message);
    } catch (e) { flash(false, e.message); }
    finally { setLoading(false); }
  };

  const handleUpdatePrice = async () => {
    const p = parseFloat(newPrice);
    if (!p || p <= 0) { flash(false, 'Enter a valid price'); return; }
    setLoading(true);
    try {
      await onUpdatePrice(stock.ticker, p);
      flash(true, `Price updated to $${p.toFixed(2)} — broadcast sent`);
      setNewPrice('');
    } catch (e) { flash(false, e.message); }
    finally { setLoading(false); }
  };

  const buyCost = qty * livePrice;
  const sharesHeld = holding?.shares ?? 0;
  const holdingValue = sharesHeld * livePrice;

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div>
          <div className={styles.tickerBig}>${stock.ticker}</div>
          <div className={styles.stockName}>{stock.name} · <span>@{stock.owner?.username}</span></div>
        </div>
        <div className={styles.priceBlock}>
          <div className={styles.priceBig}>${livePrice.toFixed(2)}</div>
          <div className={styles.liveTag}>● LIVE</div>
        </div>
      </div>

      <div className={styles.metrics}>
        <div className={styles.metric}>
          <div className={styles.metricLabel}>Shares held</div>
          <div className={styles.metricVal}>{sharesHeld}</div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricLabel}>Position value</div>
          <div className={styles.metricVal}>${holdingValue.toFixed(2)}</div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricLabel}>Your wallet</div>
          <div className={styles.metricVal}>${walletBalance.toFixed(2)}</div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricLabel}>Cost to buy {qty}</div>
          <div className={styles.metricVal}>${buyCost.toFixed(2)}</div>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>Trade</div>
        <div className={styles.tradeRow}>
          <input
            className={styles.input}
            type="number"
            min="1"
            value={qty}
            onChange={e => setQty(e.target.value)}
            placeholder="Quantity"
          />
          <button className={styles.buyBtn} onClick={handleBuy} disabled={loading}>
            Buy ${buyCost.toFixed(2)}
          </button>
          {sharesHeld > 0 && (
            <button className={styles.sellBtn} onClick={handleSell} disabled={loading}>
              Sell {qty}
            </button>
          )}
        </div>
      </div>

      {isOwner && (
        <div className={styles.ownerSection}>
          <div className={styles.sectionTitle}>
            Your stock — update price
            <span className={styles.ownerBadge}>owner</span>
          </div>
          <p className={styles.ownerNote}>
            Changing the price will broadcast a <code>TICKER_UPDATE</code> WebSocket frame to all connected clients instantly.
          </p>
          <div className={styles.tradeRow}>
            <input
              className={styles.input}
              type="number"
              step="0.01"
              min="0.01"
              value={newPrice}
              onChange={e => setNewPrice(e.target.value)}
              placeholder={`Current: $${livePrice.toFixed(2)}`}
            />
            <button className={styles.updateBtn} onClick={handleUpdatePrice} disabled={loading}>
              Broadcast update
            </button>
          </div>
        </div>
      )}

      {msg && <div className={styles.success}>{msg}</div>}
      {err && <div className={styles.error}>{err}</div>}
    </div>
  );
}
