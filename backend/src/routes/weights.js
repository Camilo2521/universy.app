/**
 * Weights Routes
 * GET    /api/weights              - Get weights (query: userId, limit, start, end)
 * POST   /api/weights              - Add weight entry
 * PUT    /api/weights/:id          - Update weight
 * DELETE /api/weights/:id          - Delete weight
 */

const express              = require('express');
const router               = express.Router();
const db                   = require('../db/connection');
const { requireUserId }    = require('../middleware/auth');

router.use(requireUserId);

// GET /api/weights
router.get('/', (req, res) => {
  const { limit, start, end } = req.query;
  const params = [req.userId];

  let sql = 'SELECT * FROM weights WHERE user_id = ?';
  if (start) { sql += ' AND date >= ?'; params.push(start); }
  if (end)   { sql += ' AND date <= ?'; params.push(end); }
  sql += ' ORDER BY date DESC';
  if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }

  res.json(db.prepare(sql).all(...params));
});

// POST /api/weights
router.post('/', (req, res) => {
  const { weight, date } = req.body;
  if (!weight) return res.status(400).json({ error: 'weight is required' });
  if (weight < 40 || weight > 200) return res.status(400).json({ error: 'Weight must be 40–200 kg' });

  const today = new Date().toISOString().split('T')[0];
  const result = db.prepare(
    'INSERT INTO weights (user_id, date, value, unit) VALUES (?, ?, ?, ?)'
  ).run(req.userId, date || today, Math.round(weight * 10) / 10, 'kg');

  res.status(201).json({ id: result.lastInsertRowid });
});

// PUT /api/weights/:id
router.put('/:id', (req, res) => {
  const { weight } = req.body;
  if (!weight) return res.status(400).json({ error: 'weight is required' });
  if (weight < 40 || weight > 200) return res.status(400).json({ error: 'Weight must be 40–200 kg' });

  const info = db.prepare(
    'UPDATE weights SET value = ? WHERE id = ? AND user_id = ?'
  ).run(Math.round(weight * 10) / 10, req.params.id, req.userId);

  if (info.changes === 0) return res.status(404).json({ error: 'Weight entry not found' });
  res.json({ success: true });
});

// DELETE /api/weights/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare(
    'DELETE FROM weights WHERE id = ? AND user_id = ?'
  ).run(req.params.id, req.userId);

  if (info.changes === 0) return res.status(404).json({ error: 'Weight entry not found' });
  res.json({ success: true });
});

module.exports = router;
