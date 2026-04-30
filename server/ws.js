const { WebSocketServer, WebSocket } = require('ws');
const jwt = require('jsonwebtoken');

let wss;

function setupWebSocket(server) {
  wss = new WebSocketServer({ server });

  wss.on('connection', (socket, req) => {
    // JWT passed via Sec-WebSocket-Protocol header (browsers can't set custom headers)
    const protocols = req.headers['sec-websocket-protocol'];
    const token = protocols ? protocols.split(',')[0].trim() : null;

    if (!token) {
      socket.close(1008, 'Missing token');
      return;
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.isAlive = true;
      console.log(`WS connected: user ${decoded.id}`);
    } catch (err) {
      socket.close(1008, 'Invalid token');
      return;
    }

    socket.on('pong', () => { socket.isAlive = true; });

    socket.on('close', () => {
      console.log(`WS disconnected: user ${socket.userId}`);
    });

    socket.on('error', (err) => {
      console.error('WS error:', err.message);
    });
  });

  // Heartbeat to detect dead connections
  const interval = setInterval(() => {
    wss.clients.forEach(socket => {
      if (!socket.isAlive) {
        socket.terminate();
        return;
      }
      socket.isAlive = false;
      socket.ping();
    });
  }, 30000);

  wss.on('close', () => clearInterval(interval));

  console.log('WebSocket server ready');
}

/**
 * Broadcast a TICKER_UPDATE to all connected clients.
 * Called by the stocks route after a price change.
 */
function broadcastTickerUpdate(ticker, price) {
  if (!wss) return;

  const message = JSON.stringify({
    type: 'TICKER_UPDATE',
    payload: { ticker, price },
  });

  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

module.exports = { setupWebSocket, broadcastTickerUpdate };
