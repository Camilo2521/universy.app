/**
 * Statistics Routes
 * GET /api/stats/weekly?week=YYYY-MM-DD   - Weekly stats starting from given Monday
 * GET /api/stats/monthly?year=YYYY&month=M - Monthly stats
 */

const express           = require('express');
const router            = express.Router();
const db                = require('../db/connection');
const { requireUserId } = require('../middleware/auth');

router.use(requireUserId);

// GET /api/stats/weekly
router.get('/weekly', (req, res) => {
  const { week } = req.query;
  if (!week) return res.status(400).json({ error: 'week (YYYY-MM-DD) query param required' });

  const start = week;
  const end   = new Date(new Date(week).setDate(new Date(week).getDate() + 6))
    .toISOString().split('T')[0];

  const weights  = db.prepare(
    'SELECT * FROM weights WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date ASC'
  ).all(req.userId, start, end);

  const workouts = db.prepare(
    'SELECT * FROM workouts WHERE user_id = ? AND date >= ? AND date <= ?'
  ).all(req.userId, start, end);

  const checksRows = db.prepare(
    'SELECT * FROM daily_checks WHERE user_id = ? AND date >= ? AND date <= ?'
  ).all(req.userId, start, end);

  const waterRows = db.prepare(
    'SELECT * FROM water_intake WHERE user_id = ? AND date >= ? AND date <= ?'
  ).all(req.userId, start, end);

  const checks = checksRows.map(r => ({ ...r, checks: JSON.parse(r.checks || '{}') }));

  const completedChecks = checks.reduce(
    (sum, c) => sum + Object.values(c.checks).filter(Boolean).length, 0
  );

  const avgWater = waterRows.length
    ? Math.round(waterRows.reduce((s, w) => s + w.glasses, 0) / waterRows.length)
    : 0;

  res.json({
    period: { start, end },
    weightChange: weights.length > 1
      ? weights[weights.length - 1].value - weights[0].value
      : 0,
    workoutDays:     new Set(workouts.map(w => w.date)).size,
    totalCalories:   workouts.reduce((s, w) => s + (w.calories || 0), 0),
    completedChecks,
    waterDays:       waterRows.length,
    averageWater:    avgWater
  });
});

// GET /api/stats/monthly
router.get('/monthly', (req, res) => {
  const year  = parseInt(req.query.year  || new Date().getFullYear());
  const month = parseInt(req.query.month ?? new Date().getMonth()); // 0-indexed

  const start = new Date(year, month, 1).toISOString().split('T')[0];
  const end   = new Date(year, month + 1, 0).toISOString().split('T')[0];

  const weights  = db.prepare(
    'SELECT * FROM weights WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date ASC'
  ).all(req.userId, start, end);

  const workouts = db.prepare(
    'SELECT * FROM workouts WHERE user_id = ? AND date >= ? AND date <= ?'
  ).all(req.userId, start, end);

  res.json({
    period:     { start, end },
    weights,
    workouts,
    daysActive: new Set(workouts.map(w => w.date)).size
  });
});

module.exports = router;
