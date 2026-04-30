import React from 'react';
import styles from './Sidebar.module.css';

export default function Sidebar({ stocks, prices, holdings, selectedTicker, onSelect }) {
  const holdingMap = {};
  holdings.forEach(h => { if (h.stock) holdingMap[h.stock.ticker] = h.shares; });

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>Market</div>
      {stocks.length === 0 && (
        <div className={styles.empty}>No stocks yet</div>
      )}
      {stocks.map(stock => {
        const livePrice = prices[stock.ticker] ?? stock.price;
        const change = livePrice - stock.price;
        const sharesHeld = holdingMap[stock.ticker] ?? 0;

        return (
          <button
            key={stock.ticker}
            className={`${styles.row} ${selectedTicker === stock.ticker ? styles.active : ''}`}
            onClick={() => onSelect(stock.ticker)}
          >
            <div className={styles.left}>
              <div className={styles.ticker}>${stock.ticker}</div>
              <div className={styles.owner}>@{stock.owner?.username}</div>
              {sharesHeld > 0 && (
                <div className={styles.held}>{sharesHeld} shares</div>
              )}
            </div>
            <div className={styles.right}>
              <div className={styles.price}>
                ${livePrice.toFixed(2)}
              </div>
              <div className={`${styles.change} ${change >= 0 ? styles.up : styles.down}`}>
                {change >= 0 ? '+' : ''}{change.toFixed(2)}
              </div>
            </div>
          </button>
        );
      })}
    </aside>
  );
}
