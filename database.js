const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'users.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    age INTEGER NOT NULL,
    address TEXT NOT NULL,
    address_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

function insertUser(name, age, address, addressType) {
  const stmt = db.prepare(
    'INSERT INTO users (name, age, address, address_type) VALUES (?, ?, ?, ?)'
  );
  const result = stmt.run(name, age, address, addressType);
  return result.lastInsertRowid;
}

function getAllUsers() {
  return db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
}

module.exports = { insertUser, getAllUsers };
