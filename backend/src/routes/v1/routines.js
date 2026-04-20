'use strict';

const express      = require('express');
const router       = express.Router();
const featureFlags = require('../../middleware/featureFlags');
const vision       = require('../../services/visionClient');
const pg           = require('../../db/postgres');

/**
 * POST /api/v1/routines/generate
 * Genera una rutina personalizada usando RAG.
 */
router.post('/generate', featureFlags.require('rag_enabled'), async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId es requerido' });

  const sqliteDb = require('../../db/connection');
  const user = sqliteDb.prepare('SELECT * FROM users WHERE external_id = ?').get(userId);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

  const result = await vision.generateRoutine({
    external_id:    userId,
    goal:           user.goal,
    current_weight: user.current_weight,
    height_cm:      user.height_cm,
    age:            user.age,
    activity_level: user.activity_level || 'moderate',
  });

  if (!result.ok && result.fallback) {
    return res.status(503).json({
      error:    'Servicio RAG no disponible',
      fallback: true,
    });
  }

  if (!result.ok) {
    return res.status(result.status || 502).json(result.data || { error: 'Error generando rutina' });
  }

  res.json(result.data);
});

/**
 * GET /api/v1/routines/:userId/active
 * Devuelve la rutina activa del usuario.
 */
router.get('/:userId/active', async (req, res) => {
  try {
    const result = await pg.query(
      `SELECT r.*, json_agg(
         json_build_object(
           'day_index', rd.day_index,
           'focus', rd.focus,
           'exercises', (
             SELECT json_agg(re.* ORDER BY re.order_index)
             FROM routine_exercises re WHERE re.day_id = rd.id
           )
         ) ORDER BY rd.day_index
       ) AS days
       FROM routines r
       JOIN routine_days rd ON rd.routine_id = r.id
       WHERE r.external_id = $1 AND r.is_active = true
       GROUP BY r.id
       LIMIT 1`,
      [req.params.userId]
    );
    if (!result?.rows?.length) {
      return res.status(404).json({ error: 'No hay rutina activa' });
    }
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Error consultando rutina' });
  }
});

module.exports = router;
