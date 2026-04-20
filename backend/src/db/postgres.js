'use strict';

const { Pool } = require('pg');

let _pool = null;

function getPool() {
  if (!_pool) {
    const connStr = process.env.PG_CONNECTION_STRING;
    if (!connStr) {
      console.warn('[postgres] PG_CONNECTION_STRING no configurada — PostgreSQL no disponible');
      return null;
    }
    _pool = new Pool({
      connectionString: connStr,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 3_000,
    });
    _pool.on('error', (err) => {
      console.error('[postgres] Error en pool:', err.message);
    });
  }
  return _pool;
}

/**
 * Ejecuta una query en PostgreSQL.
 * Retorna null (sin lanzar) si el pool no está disponible.
 */
async function query(sql, params = []) {
  const pool = getPool();
  if (!pool) return null;
  return pool.query(sql, params);
}

async function healthCheck() {
  try {
    const pool = getPool();
    if (!pool) return 'no_config';
    await pool.query('SELECT 1');
    return 'ok';
  } catch (e) {
    return `error: ${e.message}`;
  }
}

module.exports = { query, healthCheck, getPool };
