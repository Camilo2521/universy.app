#!/usr/bin/env node
'use strict';

/**
 * Aplica la migración 002 sobre el SQLite de producción.
 * Idempotente: verifica si las columnas ya existen antes de añadirlas.
 *
 * Uso: node database/migrations/003_run_migration.js
 */

const Database = require('better-sqlite3');
const path     = require('path');
const fs       = require('fs');

const DB_PATH = process.env.DB_PATH
  || path.join(__dirname, '../../database/fittracker.db');

if (!fs.existsSync(DB_PATH)) {
  console.error(`❌ Base de datos no encontrada en: ${DB_PATH}`);
  process.exit(1);
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const NEW_COLUMNS = [
  { name: 'height_cm',      def: 'REAL DEFAULT NULL' },
  { name: 'age',            def: 'INTEGER DEFAULT NULL' },
  { name: 'gender',         def: "TEXT DEFAULT NULL CHECK(gender IS NULL OR gender IN ('male','female','other'))" },
  { name: 'activity_level', def: "TEXT DEFAULT 'moderate' CHECK(activity_level IS NULL OR activity_level IN ('sedentary','light','moderate','active','very_active'))" },
  { name: 'restrictions',   def: 'TEXT DEFAULT NULL' },
];

function columnExists(tableName, colName) {
  const info = db.prepare(`PRAGMA table_info(${tableName})`).all();
  return info.some(c => c.name === colName);
}

let applied = 0;
for (const col of NEW_COLUMNS) {
  if (columnExists('users', col.name)) {
    console.log(`   → ${col.name}: ya existe, se omite`);
    continue;
  }
  db.prepare(`ALTER TABLE users ADD COLUMN ${col.name} ${col.def}`).run();
  console.log(`   ✅ ${col.name}: añadida`);
  applied++;
}

if (applied === 0) {
  console.log('✅ Migración 002 ya estaba aplicada — sin cambios');
} else {
  console.log(`✅ Migración 002 aplicada (${applied} columnas añadidas)`);
}

db.close();
