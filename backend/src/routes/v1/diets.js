'use strict';

const express      = require('express');
const router       = express.Router();
const featureFlags = require('../../middleware/featureFlags');
const vision       = require('../../services/visionClient');
const pg           = require('../../db/postgres');

/**
 * POST /api/v1/diets/generate
 * Genera un plan de dieta semanal usando el RAG.
 * Requiere feature flag rag_enabled.
 */
router.post('/generate', featureFlags.require('rag_enabled'), async (req, res) => {
  const { userId, weekStart } = req.body;
  if (!userId || !weekStart) {
    return res.status(400).json({ error: 'userId y weekStart son requeridos' });
  }

  // Obtener perfil del usuario desde SQLite (via Express existente)
  const sqliteDb = require('../../db/connection');
  const user = sqliteDb.prepare('SELECT * FROM users WHERE external_id = ?').get(userId);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

  const userProfile = {
    external_id:    userId,
    goal:           user.goal,
    current_weight: user.current_weight,
    target_weight:  user.target_weight,
    height_cm:      user.height_cm,
    age:            user.age,
    gender:         user.gender,
    activity_level: user.activity_level || 'moderate',
    restrictions:   user.restrictions || null,
  };

  const result = await vision.generateDiet(userProfile, weekStart);

  if (!result.ok && result.fallback) {
    return res.status(503).json({
      error:   'Servicio RAG no disponible temporalmente',
      message: 'El plan de dieta no puede generarse ahora. Intenta más tarde.',
      fallback: true,
    });
  }

  if (!result.ok) {
    return res.status(result.status || 502).json(result.data || { error: 'Error generando dieta' });
  }

  res.json(result.data);
});

/**
 * GET /api/v1/diets/:userId/current
 * Devuelve el plan de dieta activo de la semana actual.
 */
router.get('/:userId/current', async (req, res) => {
  const weekStart = _currentWeekStart();
  try {
    const result = await pg.query(
      `SELECT dp.*, json_agg(
         json_build_object(
           'day_of_week', dd.day_of_week,
           'total_calories', dd.total_calories,
           'meals', (
             SELECT json_agg(dm.*) FROM diet_meals dm WHERE dm.day_id = dd.id
           )
         ) ORDER BY dd.day_of_week
       ) AS days
       FROM diet_plans dp
       JOIN diet_days dd ON dd.plan_id = dp.id
       WHERE dp.external_id = $1 AND dp.week_start = $2
       GROUP BY dp.id`,
      [req.params.userId, weekStart]
    );
    if (!result?.rows?.length) {
      return res.status(404).json({ error: 'No hay plan de dieta para esta semana' });
    }
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Error consultando plan de dieta' });
  }
});

/**
 * PUT /api/v1/diets/meals/:mealId
 * Ajuste manual de una comida del plan.
 */
router.put('/meals/:mealId', async (req, res) => {
  const { name, calories, protein_g, carbs_g, fat_g } = req.body;
  try {
    await pg.query(
      `UPDATE diet_meals
       SET name = COALESCE($1, name),
           calories = COALESCE($2, calories),
           protein_g = COALESCE($3, protein_g),
           carbs_g = COALESCE($4, carbs_g),
           fat_g = COALESCE($5, fat_g),
           manual_override = true
       WHERE id = $6`,
      [name, calories, protein_g, carbs_g, fat_g, req.params.mealId]
    );
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Error actualizando comida' });
  }
});

function _currentWeekStart() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().split('T')[0];
}

module.exports = router;
