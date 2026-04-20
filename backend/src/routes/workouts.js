/**
 * Workouts Routes
 * GET  /api/workouts          - Get workouts (query: userId, limit, start, end)
 * POST /api/workouts          - Log a workout
 * DELETE /api/workouts/:id    - Delete a workout
 */

const express           = require('express');
const router            = express.Router();
const db                = require('../db/connection');
const { requireUserId } = require('../middleware/auth');

const VALID_TYPES      = ['strength', 'cardio', 'flexibility'];
const VALID_INTENSITIES = ['low', 'medium', 'high'];

const CALORIE_FACTORS = {
  strength:    { low: 4, medium: 6, high: 8 },
  cardio:      { low: 8, medium: 12, high: 15 },
  flexibility: { low: 2, medium: 3, high: 4 }
};

function estimateCalories(type, duration, intensity) {
  return Math.round(duration * (CALORIE_FACTORS[type]?.[intensity] || 5));
}

router.use(requireUserId);

// GET /api/workouts
router.get('/', (req, res) => {
  const { limit, start, end } = req.query;
  const params = [req.userId];

  let sql = 'SELECT * FROM workouts WHERE user_id = ?';
  if (start) { sql += ' AND date >= ?'; params.push(start); }
  if (end)   { sql += ' AND date <= ?'; params.push(end); }
  sql += ' ORDER BY date DESC';
  if (limit) { sql += ' LIMIT ?'; params.push(parseInt(limit)); }

  res.json(db.prepare(sql).all(...params));
});

// POST /api/workouts
router.post('/', (req, res) => {
  const { type, duration, intensity, date, notes } = req.body;

  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: `type must be one of: ${VALID_TYPES.join(', ')}` });
  }
  if (!VALID_INTENSITIES.includes(intensity)) {
    return res.status(400).json({ error: `intensity must be one of: ${VALID_INTENSITIES.join(', ')}` });
  }
  if (!duration || duration <= 0) {
    return res.status(400).json({ error: 'duration (minutes) is required and must be > 0' });
  }

  const today    = new Date().toISOString().split('T')[0];
  const calories = estimateCalories(type, duration, intensity);

  const result = db.prepare(`
    INSERT INTO workouts (user_id, date, type, duration, intensity, calories, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.userId, date || today, type, duration, intensity, calories, notes || null);

  res.status(201).json({ id: result.lastInsertRowid, calories });
});

// DELETE /api/workouts/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare(
    'DELETE FROM workouts WHERE id = ? AND user_id = ?'
  ).run(req.params.id, req.userId);

  if (info.changes === 0) return res.status(404).json({ error: 'Workout not found' });
  res.json({ success: true });
});

module.exports = router;
