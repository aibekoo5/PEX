import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';

const WS_URL = process.env.REACT_APP_WS_URL || `ws://${window.location.hostname}:5000`;
const WSContext = createContext(null);

export function WSProvider({ children }) {
  const { token } = useAuth();
  const [prices, setPrices] = useState({});
  const [wsStatus, setWsStatus] = useState('disconnected');
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);

  const connect = useCallback(() => {
    if (!token) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    // Pass JWT via Sec-WebSocket-Protocol (only header browsers allow for WS)
    const ws = new WebSocket(WS_URL, [token]);
    wsRef.current = ws;
    setWsStatus('connecting');

    ws.onopen = () => {
      setWsStatus('connected');
      console.log('WS connected');
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'TICKER_UPDATE') {
          const { ticker, price } = msg.payload;
          setPrices(prev => ({ ...prev, [ticker]: price }));
        }
      } catch (e) {
        console.error('WS parse error:', e);
      }
    };

    ws.onclose = () => {
      setWsStatus('disconnected');
      // Auto-reconnect after 3s
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = (err) => {
      console.error('WS error:', err);
      ws.close();
    };
  }, [token]);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return (
    <WSContext.Provider value={{ prices, wsStatus, setPrices }}>
      {children}
    </WSContext.Provider>
  );
}

export const useWS = () => useContext(WSContext);
