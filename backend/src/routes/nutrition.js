/**
 * Nutrition Routes
 * GET  /api/nutrition         - Get nutrition entries (query: start, end)
 * POST /api/nutrition         - Log nutrition entry
 * POST /api/nutrition/meal    - Log detected meal (from ML food detector)
 * DELETE /api/nutrition/:id   - Delete nutrition entry
 */

const express           = require('express');
const router            = express.Router();
const db                = require('../db/connection');
const { requireUserId } = require('../middleware/auth');

router.use(requireUserId);

// GET /api/nutrition
router.get('/', (req, res) => {
  const { start, end, limit } = req.query;
  const params = [req.userId];

  let sql = 'SELECT * FROM nutrition WHERE user_id = ?';
  if (start) { sql += ' AND date >= ?'; params.push(start); }
  if (end)   { sql += ' AND date <= ?'; params.push(end); }
  sql += ' ORDER BY date DESC';
  if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }

  res.json(db.prepare(sql).all(...params));
});

// POST /api/nutrition
router.post('/', (req, res) => {
  const { date, mealType, calories, protein, carbs, fat } = req.body;
  const today = new Date().toISOString().split('T')[0];

  const result = db.prepare(`
    INSERT INTO nutrition (user_id, date, meal_type, calories, protein, carbs, fat)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.userId, date || today, mealType || null, calories || 0, protein || 0, carbs || 0, fat || 0);

  res.status(201).json({ id: result.lastInsertRowid });
});

// POST /api/nutrition/meal  (ML-detected meal)
router.post('/meal', (req, res) => {
  const { date, name, calories, protein, carbs, fat, confidence, detectedBy } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const today = new Date().toISOString().split('T')[0];
  const result = db.prepare(`
    INSERT INTO meals (user_id, date, name, calories, protein, carbs, fat, confidence, detected_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.userId, date || today, name,
    calories || 0, protein || 0, carbs || 0, fat || 0,
    confidence || null, detectedBy || 'manual'
  );

  res.status(201).json({ id: result.lastInsertRowid });
});

// GET /api/nutrition/meals
router.get('/meals', (req, res) => {
  const { start, end } = req.query;
  const params = [req.userId];

  let sql = 'SELECT * FROM meals WHERE user_id = ?';
  if (start) { sql += ' AND date >= ?'; params.push(start); }
  if (end)   { sql += ' AND date <= ?'; params.push(end); }
  sql += ' ORDER BY date DESC';

  res.json(db.prepare(sql).all(...params));
});

// DELETE /api/nutrition/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare(
    'DELETE FROM nutrition WHERE id = ? AND user_id = ?'
  ).run(req.params.id, req.userId);

  if (info.changes === 0) return res.status(404).json({ error: 'Entry not found' });
  res.json({ success: true });
});

module.exports = router;
