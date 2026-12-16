require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const os = require('os');

const app = express();
app.use(express.json());

const {
  MONGO_URI,
  APP_NAME = 'expense-tracker',
  APP_ENV = 'dev',
  APP_TIER = 'small',
  OWNER_TEAM = 'platform',
  DB_HOST = 'localhost',
  PORT = 3000
} = process.env;

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.error('MongoDB Error:', err));

const expenseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  amount: { type: Number, required: true },
  category: { type: String, enum: ['Food', 'Travel', 'Shopping', 'Bills', 'Other'], default: 'Other' },
  createdAt: { type: Date, default: Date.now }
});

const Expense = mongoose.model('Expense', expenseSchema);

// Health check for Calm Post-Create & Runbook
app.get('/api/health', async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ status: 'unhealthy', db: 'disconnected' });
  }
  const count = await Expense.countDocuments();
  res.json({ status: 'healthy', db: 'connected', app: APP_NAME, env: APP_ENV, expenseCount: count });
});

// Blueprint metadata for UI banner
app.get('/api/meta', (req, res) => {
  res.json({ appName: APP_NAME, env: APP_ENV, tier: APP_TIER, owner: OWNER_TEAM, appHost: os.hostname(), dbHost: DB_HOST });
});

// CRUD endpoints
app.get('/api/expenses', async (req, res) => {
  res.json(await Expense.find().sort({ createdAt: -1 }));
});

app.post('/api/expenses', async (req, res) => {
  const expense = await Expense.create({
    title: req.body.title,
    amount: Number(req.body.amount),
    category: req.body.category
  });
  res.status(201).json(expense);
});

app.delete('/api/expenses/:id', async (req, res) => {
  await Expense.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

app.listen(PORT, '0.0.0.0', () => console.log(`Expense API running on port ${PORT}`));