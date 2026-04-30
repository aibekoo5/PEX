# PEX — Personal Exchange

A real-time trading platform where every user is a public company.

## Architecture

```
pex/
├── server/          # Node.js + Express + ws (WebSocket)
│   ├── index.js     # Entry point
│   ├── ws.js        # Raw WebSocket server + broadcast
│   ├── models/      # User, Stock, Holding (Mongoose)
│   ├── routes/      # auth, stocks, trades
│   └── middleware/  # JWT auth
└── client/          # React app
    └── src/
        ├── context/ # AuthContext, WSContext (live prices)
        ├── pages/   # AuthPage, Dashboard
        └── components/
```

## Key Design Decisions

| Constraint | Implementation |
|---|---|
| No Socket.io | Raw `ws` library only |
| No polling | WebSocket `onmessage` updates price state |
| JWT via WS | Passed in `Sec-WebSocket-Protocol` header |
| Net worth never stored | Calculated client-side from live prices |
| Atomic buy | Single logic block: check → deduct → add shares |
| 403 on wrong owner | Checked in PATCH `/stocks/:ticker/price` |

## Local Setup

### 1. Server

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm run dev
```

### 2. Client

```bash
cd client
npm install
cp .env.example .env
# Edit .env if your server isn't on localhost:5000
npm start
```

## Deployment

### Backend → Render

1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your GitHub repo, set **Root Directory** to `server`
3. Build command: `npm install`
4. Start command: `node index.js`
5. Set environment variables:
   - `MONGO_URI` — your MongoDB Atlas connection string
   - `JWT_SECRET` — a long random string
   - `CLIENT_URL` — your Vercel frontend URL (e.g. `https://pex.vercel.app`)

### Frontend → Vercel

1. Import your repo on [vercel.com](https://vercel.com)
2. Set **Root Directory** to `client`
3. Set environment variables:
   - `REACT_APP_API_URL` — `https://your-backend.onrender.com/api`
   - `REACT_APP_WS_URL` — `wss://your-backend.onrender.com`

## WebSocket Protocol

All messages follow this exact format:

```json
{
  "type": "TICKER_UPDATE",
  "payload": {
    "ticker": "DEV",
    "price": 142.50
  }
}
```

## Net Worth Formula

```
Net Worth = Wallet Balance + Σ(shares_held × live_price)
```

This is **never stored in the database**. It is calculated in real-time on the client from WebSocket price updates.
