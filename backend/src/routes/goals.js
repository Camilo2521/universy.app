/**
 * Goals Routes
 * GET /api/goals       - Get active goal
 * POST /api/goals      - Set or update goal
 */

const express           = require('express');
const router            = express.Router();
const db                = require('../db/connection');
const { requireUserId } = require('../middleware/auth');

const VALID_GOALS = ['lose', 'gain', 'maintain'];

router.use(requireUserId);

// GET /api/goals
router.get('/', (req, res) => {
  const goal = db.prepare(
    'SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
  ).get(req.userId);
  res.json(goal || null);
});

// POST /api/goals  (create or update)
router.post('/', (req, res) => {
  const { goal, targetWeight, startWeight, currentWeight } = req.body;

  if (!VALID_GOALS.includes(goal)) {
    return res.status(400).json({ error: `goal must be one of: ${VALID_GOALS.join(', ')}` });
  }
  if (!targetWeight || targetWeight < 40 || targetWeight > 200) {
    return res.status(400).json({ error: 'targetWeight must be 40–200 kg' });
  }

  const existing = db.prepare(
    'SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
  ).get(req.userId);

  if (existing) {
    db.prepare(`
      UPDATE goals
      SET goal = ?, target_weight = ?, current_weight = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(goal, targetWeight, currentWeight || existing.current_weight, existing.id);
    res.json({ id: existing.id });
  } else {
    const result = db.prepare(`
      INSERT INTO goals (user_id, goal, target_weight, start_weight, current_weight)
      VALUES (?, ?, ?, ?, ?)
    `).run(req.userId, goal, targetWeight, startWeight || currentWeight || null, currentWeight || null);
    res.status(201).json({ id: result.lastInsertRowid });
  }
});

module.exports = router;
