const express = require('express');
const Stock = require('../models/Stock');
const Holding = require('../models/Holding');
const auth = require('../middleware/auth');
const { broadcastTickerUpdate } = require('../ws');

const router = express.Router();

// GET /api/stocks — list all stocks with owner info
router.get('/', auth, async (req, res) => {
  try {
    const stocks = await Stock.find().populate('owner', 'username');
    res.json(stocks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/stocks/my — get the current user's stock (if any)
router.get('/my', auth, async (req, res) => {
  try {
    const stock = await Stock.findOne({ owner: req.user._id });
    res.json(stock || null);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/stocks/create — create one stock per user
router.post('/create', auth, async (req, res) => {
  try {
    const existing = await Stock.findOne({ owner: req.user._id });
    if (existing) {
      return res.status(409).json({ error: 'You already have a stock' });
    }

    const { ticker, name, price } = req.body;
    if (!ticker || !name || !price) {
      return res.status(400).json({ error: 'ticker, name, and price are required' });
    }

    const tickerUpper = ticker.toUpperCase().trim();
    if (!/^[A-Z]{1,6}$/.test(tickerUpper)) {
      return res.status(400).json({ error: 'Ticker must be 1-6 uppercase letters' });
    }

    const taken = await Stock.findOne({ ticker: tickerUpper });
    if (taken) return res.status(409).json({ error: 'Ticker already taken' });

    const stock = await Stock.create({
      ticker: tickerUpper,
      name,
      price: parseFloat(price),
      owner: req.user._id,
    });

    res.status(201).json(stock);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/stocks/:ticker/price — owner only, broadcasts via WebSocket
router.patch('/:ticker/price', auth, async (req, res) => {
  try {
    const stock = await Stock.findOne({ ticker: req.params.ticker.toUpperCase() });
    if (!stock) return res.status(404).json({ error: 'Stock not found' });

    // 403 if not the owner
    if (stock.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: you do not own this stock' });
    }

    const { price } = req.body;
    if (!price || isNaN(price) || parseFloat(price) <= 0) {
      return res.status(400).json({ error: 'Valid price required' });
    }

    stock.price = parseFloat(price);
    await stock.save();

    // Broadcast to ALL connected WebSocket clients
    broadcastTickerUpdate(stock.ticker, stock.price);

    res.json({ ticker: stock.ticker, price: stock.price });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/stocks/holdings — get current user's holdings with live ticker symbols
router.get('/holdings', auth, async (req, res) => {
  try {
    const holdings = await Holding.find({ user: req.user._id })
      .populate('stock', 'ticker name price');
    res.json(holdings);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
