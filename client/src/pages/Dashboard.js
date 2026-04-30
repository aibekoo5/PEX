import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useWS } from '../context/WSContext';
import Sidebar from '../components/Sidebar';
import StockDetail from '../components/StockDetail';
import Topbar from '../components/Topbar';
import CreateStock from '../components/CreateStock';
import styles from './Dashboard.module.css';

const API = process.env.REACT_APP_API_URL || '/api';

export default function Dashboard() {
  const { token, user, updateUser } = useAuth();
  const { prices, setPrices } = useWS();

  const [stocks, setStocks] = useState([]);
  const [holdings, setHoldings] = useState([]);
  const [myStock, setMyStock] = useState(null);
  const [selectedTicker, setSelectedTicker] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const fetchAll = useCallback(async () => {
    const [stocksRes, holdingsRes, myRes] = await Promise.all([
      fetch(`${API}/stocks`, { headers: authHeaders }),
      fetch(`${API}/stocks/holdings`, { headers: authHeaders }),
      fetch(`${API}/stocks/my`, { headers: authHeaders }),
    ]);
    const [stocksData, holdingsData, myData] = await Promise.all([
      stocksRes.json(), holdingsRes.json(), myRes.json(),
    ]);

    setStocks(Array.isArray(stocksData) ? stocksData : []);
    setHoldings(Array.isArray(holdingsData) ? holdingsData : []);
    setMyStock(myData || null);

    // Seed initial prices into WS context from REST data
    const initial = {};
    (Array.isArray(stocksData) ? stocksData : []).forEach(s => { initial[s.ticker] = s.price; });
    setPrices(prev => ({ ...initial, ...prev }));

    if (Array.isArray(stocksData) && stocksData.length > 0 && !selectedTicker) {
      setSelectedTicker(stocksData[0].ticker);
    }
  }, [token]); // eslint-disable-line

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Calculate net worth ENTIRELY on the client from live WebSocket prices
  const netWorth = user
    ? user.walletBalance + holdings.reduce((sum, h) => {
        const livePrice = prices[h.stock?.ticker] ?? h.stock?.price ?? 0;
        return sum + h.shares * livePrice;
      }, 0)
    : 0;

  const selectedStock = stocks.find(s => s.ticker === selectedTicker);
  const selectedHolding = holdings.find(h => h.stock?.ticker === selectedTicker);

  const onBuy = async (ticker, quantity) => {
    const res = await fetch(`${API}/trades/buy`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ ticker, quantity }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    updateUser({ walletBalance: data.newWalletBalance });
    await fetchAll();
    return data;
  };

  const onSell = async (ticker, quantity) => {
    const res = await fetch(`${API}/trades/sell`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ ticker, quantity }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    updateUser({ walletBalance: data.newWalletBalance });
    await fetchAll();
    return data;
  };

  const onUpdatePrice = async (ticker, price) => {
    const res = await fetch(`${API}/stocks/${ticker}/price`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ price }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    await fetchAll();
    return data;
  };

  const onStockCreated = async () => {
    setShowCreate(false);
    await fetchAll();
  };

  return (
    <div className={styles.shell}>
      <Topbar
        user={user}
        netWorth={netWorth}
        myStock={myStock}
        onCreateStock={() => setShowCreate(true)}
      />
      <div className={styles.body}>
        <Sidebar
          stocks={stocks}
          prices={prices}
          holdings={holdings}
          selectedTicker={selectedTicker}
          onSelect={setSelectedTicker}
        />
        <main className={styles.main}>
          {showCreate ? (
            <CreateStock token={token} onCreated={onStockCreated} onCancel={() => setShowCreate(false)} />
          ) : selectedStock ? (
            <StockDetail
              stock={selectedStock}
              livePrice={prices[selectedStock.ticker] ?? selectedStock.price}
              holding={selectedHolding}
              isOwner={myStock?.ticker === selectedStock.ticker}
              walletBalance={user?.walletBalance ?? 0}
              onBuy={onBuy}
              onSell={onSell}
              onUpdatePrice={onUpdatePrice}
            />
          ) : (
            <div className={styles.empty}>
              <p>Select a stock from the sidebar to start trading.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
