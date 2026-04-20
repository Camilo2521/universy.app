/**
 * Users Routes
 * GET  /api/users/:id        - Get user profile
 * POST /api/users            - Create user
 * PUT  /api/users/:id        - Update user profile
 */

const express = require('express');
const router  = express.Router();
const db      = require('../db/connection');

// GET /api/users/:id
router.get('/:id', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE external_id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// POST /api/users
router.post('/', (req, res) => {
  const {
    externalId, name, currentWeight, targetWeight, goal, goalType, startWeight,
    heightCm, age, gender, activityLevel, restrictions,
  } = req.body;

  if (!externalId || !name) {
    return res.status(400).json({ error: 'externalId and name are required' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE external_id = ?').get(externalId);
  if (existing) {
    return res.status(409).json({ error: 'User already exists', id: existing.id });
  }

  const result = db.prepare(`
    INSERT INTO users (external_id, name, current_weight, target_weight, goal, goal_type, start_weight,
                       height_cm, age, gender, activity_level, restrictions)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    externalId, name,
    currentWeight || null, targetWeight || null, goal || null, goalType || null, startWeight || null,
    heightCm || null, age || null, gender || null, activityLevel || null, restrictions || null,
  );

  res.status(201).json({ id: result.lastInsertRowid });
});

// PUT /api/users/:id
router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM users WHERE external_id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'User not found' });

  const {
    name, currentWeight, targetWeight, goal, goalType, startWeight, completedOnboarding,
    heightCm, age, gender, activityLevel, restrictions,
  } = req.body;

  db.prepare(`
    UPDATE users
    SET name = ?, current_weight = ?, target_weight = ?, goal = ?,
        goal_type = ?, start_weight = ?, completed_onboarding = ?,
        height_cm = ?, age = ?, gender = ?, activity_level = ?, restrictions = ?,
        updated_at = datetime('now')
    WHERE external_id = ?
  `).run(
    name ?? existing.name,
    currentWeight ?? existing.current_weight,
    targetWeight ?? existing.target_weight,
    goal ?? existing.goal,
    goalType ?? existing.goal_type,
    startWeight ?? existing.start_weight,
    completedOnboarding != null ? (completedOnboarding ? 1 : 0) : existing.completed_onboarding,
    heightCm      !== undefined ? heightCm      : existing.height_cm,
    age           !== undefined ? age           : existing.age,
    gender        !== undefined ? gender        : existing.gender,
    activityLevel !== undefined ? activityLevel : existing.activity_level,
    restrictions  !== undefined ? restrictions  : existing.restrictions,
    req.params.id
  );

  res.json({ success: true });
});

module.exports = router;
