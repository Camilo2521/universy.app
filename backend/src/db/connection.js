/**
 * SQLite database connection
 * Uses better-sqlite3 for synchronous, high-performance access
 */

const Database = require('better-sqlite3');
const path     = require('path');
const fs       = require('fs');

const dbPath = path.resolve(
  process.env.DB_PATH || path.join(__dirname, '../../../database/fittracker.db')
);

// Ensure the directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Performance and safety pragmas
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

module.exports = db;
