const express = require('express');
const User = require('../models/User');
const Stock = require('../models/Stock');
const Holding = require('../models/Holding');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/trades/buy — atomic: verify funds, deduct balance, add shares
router.post('/buy', auth, async (req, res) => {
  try {
    const { ticker, quantity } = req.body;

    if (!ticker || !quantity || quantity <= 0 || !Number.isInteger(quantity)) {
      return res.status(400).json({ error: 'Valid ticker and positive integer quantity required' });
    }

    const stock = await Stock.findOne({ ticker: ticker.toUpperCase() });
    if (!stock) return res.status(404).json({ error: 'Stock not found' });

    const buyer = await User.findById(req.user._id);
    const totalCost = quantity * stock.price;

    // Atomic check — single logic block
    if (buyer.walletBalance < totalCost) {
      return res.status(400).json({
        error: `Insufficient funds. Need $${totalCost.toFixed(2)}, have $${buyer.walletBalance.toFixed(2)}`,
      });
    }

    // Deduct balance
    buyer.walletBalance -= totalCost;
    await buyer.save();

    // Add shares (upsert holding)
    await Holding.findOneAndUpdate(
      { user: buyer._id, stock: stock._id },
      { $inc: { shares: quantity } },
      { upsert: true, new: true }
    );

    res.json({
      message: `Bought ${quantity} share(s) of $${stock.ticker}`,
      totalCost: parseFloat(totalCost.toFixed(2)),
      newWalletBalance: parseFloat(buyer.walletBalance.toFixed(2)),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/trades/sell
router.post('/sell', auth, async (req, res) => {
  try {
    const { ticker, quantity } = req.body;

    if (!ticker || !quantity || quantity <= 0 || !Number.isInteger(quantity)) {
      return res.status(400).json({ error: 'Valid ticker and positive integer quantity required' });
    }

    const stock = await Stock.findOne({ ticker: ticker.toUpperCase() });
    if (!stock) return res.status(404).json({ error: 'Stock not found' });

    const holding = await Holding.findOne({ user: req.user._id, stock: stock._id });
    if (!holding || holding.shares < quantity) {
      return res.status(400).json({ error: 'Not enough shares to sell' });
    }

    const proceeds = quantity * stock.price;

    holding.shares -= quantity;
    if (holding.shares === 0) {
      await holding.deleteOne();
    } else {
      await holding.save();
    }

    const buyer = await User.findById(req.user._id);
    buyer.walletBalance += proceeds;
    await buyer.save();

    res.json({
      message: `Sold ${quantity} share(s) of $${stock.ticker}`,
      proceeds: parseFloat(proceeds.toFixed(2)),
      newWalletBalance: parseFloat(buyer.walletBalance.toFixed(2)),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
