'use strict';

const express = require('express');
const router  = express.Router();
const pg      = require('../../db/postgres');

/**
 * POST /api/v1/progress/metrics
 * Calcula y persiste IMC, TMB y TDEE del usuario.
 */
router.post('/metrics', async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId es requerido' });

  const sqliteDb = require('../../db/connection');
  const user = sqliteDb.prepare('SELECT * FROM users WHERE external_id = ?').get(userId);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

  const weight = user.current_weight;
  const height = user.height_cm;
  const age    = user.age;
  const gender = user.gender;

  if (!weight || !height || !age) {
    return res.status(422).json({
      error:   'Perfil físico incompleto',
      missing: ['height_cm', 'age', 'gender'].filter(f => !user[f]),
    });
  }

  // IMC
  const bmi = weight / ((height / 100) ** 2);

  // TMB — Harris-Benedict revisado (Mifflin-St Jeor)
  let bmr;
  if (gender === 'female') {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  }

  // TDEE — factor de actividad
  const activityFactors = {
    sedentary:  1.2,
    light:      1.375,
    moderate:   1.55,
    active:     1.725,
    very_active: 1.9,
  };
  const factor = activityFactors[user.activity_level] || 1.55;
  const tdee   = bmr * factor;

  // Objetivo calórico según meta
  let calorieTarget = tdee;
  if (user.goal === 'lose')     calorieTarget = tdee - 400;
  else if (user.goal === 'gain') calorieTarget = tdee + 300;

  const metrics = {
    bmi:            Math.round(bmi * 10) / 10,
    bmr:            Math.round(bmr),
    tdee:           Math.round(tdee),
    calorie_target: Math.round(calorieTarget),
  };

  // Persistir en Postgres
  try {
    await pg.query(
      `INSERT INTO physical_metrics (external_id, bmi, bmr, tdee, calorie_target, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (external_id, measured_at) DO UPDATE
       SET bmi=$2, bmr=$3, tdee=$4, calorie_target=$5`,
      [userId, metrics.bmi, metrics.bmr, metrics.tdee, metrics.calorie_target]
    );
  } catch (e) {
    console.warn('[progress] No se pudo persistir métricas en Postgres:', e.message);
  }

  res.json(metrics);
});

/**
 * GET /api/v1/progress/:userId/metrics
 * Historial de métricas físicas.
 */
router.get('/:userId/metrics', async (req, res) => {
  try {
    const result = await pg.query(
      `SELECT measured_at, bmi, bmr, tdee, calorie_target
       FROM physical_metrics
       WHERE external_id = $1
       ORDER BY measured_at DESC
       LIMIT 30`,
      [req.params.userId]
    );
    res.json(result?.rows || []);
  } catch (e) {
    res.status(500).json({ error: 'Error consultando métricas' });
  }
});

module.exports = router;
