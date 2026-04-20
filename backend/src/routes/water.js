/**
 * Water Intake Routes
 * GET  /api/water/:date   - Get water intake for a date
 * POST /api/water         - Set water intake for a date
 * GET  /api/water         - Get water intake for date range (query: start, end)
 */

const express           = require('express');
const router            = express.Router();
const db                = require('../db/connection');
const { requireUserId } = require('../middleware/auth');

router.use(requireUserId);

// GET /api/water  (date range)
router.get('/', (req, res) => {
  const { start, end } = req.query;
  const params = [req.userId];

  let sql = 'SELECT * FROM water_intake WHERE user_id = ?';
  if (start) { sql += ' AND date >= ?'; params.push(start); }
  if (end)   { sql += ' AND date <= ?'; params.push(end); }
  sql += ' ORDER BY date DESC';

  res.json(db.prepare(sql).all(...params));
});

// GET /api/water/:date
router.get('/:date', (req, res) => {
  const row = db.prepare(
    'SELECT * FROM water_intake WHERE user_id = ? AND date = ?'
  ).get(req.userId, req.params.date);
  res.json({ glasses: row ? row.glasses : 0, ml: row ? row.ml : 0 });
});

// POST /api/water
router.post('/', (req, res) => {
  const { glasses, date } = req.body;
  if (glasses == null || glasses < 0 || glasses > 20) {
    return res.status(400).json({ error: 'glasses must be 0–20' });
  }

  const today = date || new Date().toISOString().split('T')[0];
  const ml    = glasses * 250;

  const existing = db.prepare(
    'SELECT id FROM water_intake WHERE user_id = ? AND date = ?'
  ).get(req.userId, today);

  if (existing) {
    db.prepare(
      'UPDATE water_intake SET glasses = ?, ml = ? WHERE id = ?'
    ).run(glasses, ml, existing.id);
    res.json({ success: true, glasses, ml });
  } else {
    const result = db.prepare(
      'INSERT INTO water_intake (user_id, date, glasses, ml) VALUES (?, ?, ?, ?)'
    ).run(req.userId, today, glasses, ml);
    res.status(201).json({ id: result.lastInsertRowid, glasses, ml });
  }
});

module.exports = router;
