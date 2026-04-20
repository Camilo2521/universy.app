/**
 * Database migration runner
 * Applies SQL migration files in order
 * Run: node src/db/migrate.js
 */

require('dotenv').config();

const fs   = require('fs');
const path = require('path');
const db   = require('./connection');

const MIGRATIONS_DIR = path.join(__dirname, '../../../database/migrations');

// Create migrations tracking table
db.exec(`
  CREATE TABLE IF NOT EXISTS _migrations (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    filename  TEXT UNIQUE NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

function getApplied() {
  return db.prepare('SELECT filename FROM _migrations').all().map(r => r.filename);
}

function applyMigration(filename, sql) {
  db.transaction(() => {
    db.exec(sql);
    db.prepare('INSERT INTO _migrations (filename) VALUES (?)').run(filename);
  })();
  console.log(`  ✅ Applied: ${filename}`);
}

function run() {
  console.log('🔄 Running database migrations...');
  console.log(`   Path: ${MIGRATIONS_DIR}`);

  if (!fs.existsSync(MIGRATIONS_DIR)) {
    console.error('❌ Migrations directory not found:', MIGRATIONS_DIR);
    process.exit(1);
  }

  const applied  = getApplied();
  const files    = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort();

  if (files.length === 0) {
    console.log('   No migration files found.');
    return;
  }

  let count = 0;
  for (const file of files) {
    if (applied.includes(file)) {
      console.log(`  ⏭️  Skipped: ${file} (already applied)`);
      continue;
    }
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    applyMigration(file, sql);
    count++;
  }

  console.log(`\n✅ Migrations complete. ${count} new migration(s) applied.`);
}

run();
