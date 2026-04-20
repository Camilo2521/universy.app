/**
 * Daily Checks Routes
 * GET  /api/checks/:date      - Get checks for a specific date
 * POST /api/checks/toggle     - Toggle a check on/off
 * GET  /api/checks            - Get checks for date range (query: start, end)
 */

const express           = require('express');
const router            = express.Router();
const db                = require('../db/connection');
const { requireUserId } = require('../middleware/auth');

router.use(requireUserId);

// GET /api/checks  (date range)
router.get('/', (req, res) => {
  const { start, end } = req.query;
  const params = [req.userId];

  let sql = 'SELECT * FROM daily_checks WHERE user_id = ?';
  if (start) { sql += ' AND date >= ?'; params.push(start); }
  if (end)   { sql += ' AND date <= ?'; params.push(end); }
  sql += ' ORDER BY date DESC';

  const rows = db.prepare(sql).all(...params);
  // Parse stored JSON checks
  res.json(rows.map(r => ({ ...r, checks: JSON.parse(r.checks || '{}') })));
});

// GET /api/checks/:date
router.get('/:date', (req, res) => {
  const row = db.prepare(
    'SELECT * FROM daily_checks WHERE user_id = ? AND date = ?'
  ).get(req.userId, req.params.date);

  res.json(row ? JSON.parse(row.checks || '{}') : {});
});

// POST /api/checks/toggle
router.post('/toggle', (req, res) => {
  const { checkId, date } = req.body;
  if (!checkId) return res.status(400).json({ error: 'checkId is required' });

  const today = date || new Date().toISOString().split('T')[0];
  const existing = db.prepare(
    'SELECT * FROM daily_checks WHERE user_id = ? AND date = ?'
  ).get(req.userId, today);

  const checks = existing ? JSON.parse(existing.checks || '{}') : {};
  checks[checkId] = !checks[checkId];
  const checksJson = JSON.stringify(checks);

  if (existing) {
    db.prepare(
      'UPDATE daily_checks SET checks = ? WHERE id = ?'
    ).run(checksJson, existing.id);
    res.json({ checks });
  } else {
    db.prepare(
      'INSERT INTO daily_checks (user_id, date, checks) VALUES (?, ?, ?)'
    ).run(req.userId, today, checksJson);
    res.status(201).json({ checks });
  }
});

module.exports = router;
