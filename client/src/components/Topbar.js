import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useWS } from '../context/WSContext';
import styles from './Topbar.module.css';

export default function Topbar({ user, netWorth, myStock, onCreateStock }) {
  const { logout } = useAuth();
  const { wsStatus } = useWS();

  return (
    <header className={styles.bar}>
      <div className={styles.left}>
        <div className={styles.logo}>
          <span className={styles.dot} />
          PEX
        </div>
        <span className={`${styles.ws} ${styles[wsStatus]}`}>
          <span className={styles.wsDot} />
          {wsStatus === 'connected' ? 'Live' : wsStatus === 'connecting' ? 'Connecting…' : 'Reconnecting…'}
        </span>
      </div>

      <div className={styles.right}>
        <div className={styles.stat}>
          <span className={styles.label}>Wallet</span>
          <span className={styles.val}>${(user?.walletBalance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.label}>Net Worth</span>
          <span className={`${styles.val} ${styles.green}`}>${netWorth.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div className={styles.divider} />
        {!myStock && (
          <button className={styles.createBtn} onClick={onCreateStock}>+ Issue stock</button>
        )}
        {myStock && (
          <span className={styles.myTicker}>${myStock.ticker}</span>
        )}
        <span className={styles.username}>@{user?.username}</span>
        <button className={styles.logout} onClick={logout}>Logout</button>
      </div>
    </header>
  );
}
