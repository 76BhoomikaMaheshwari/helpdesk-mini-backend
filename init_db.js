const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'helpdesk.db');

const db = new sqlite3.Database(DB_PATH);

db.serialize(()=>{
  db.run(`CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    description TEXT,
    priority TEXT,
    requester TEXT,
    assignee TEXT,
    status TEXT,
    created_at TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER,
    author TEXT,
    text TEXT,
    created_at TEXT,
    FOREIGN KEY(ticket_id) REFERENCES tickets(id)
  )`);
  console.log('DB initialized at', DB_PATH);
  db.close();
});
