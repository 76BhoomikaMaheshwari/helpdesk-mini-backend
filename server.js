const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'helpdesk.db');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// open DB
const db = new sqlite3.Database(DB_PATH);

// Simple health check
app.get('/health', (req,res)=> res.json({status:'ok'}));

// Tickets routes
app.get('/tickets', (req,res)=>{
  db.all("SELECT * FROM tickets ORDER BY created_at DESC",[],(err,rows)=>{
    if(err) return res.status(500).json({error:err.message});
    res.json(rows);
  });
});

app.post('/tickets', (req,res)=>{
  const {title, description, priority, requester} = req.body;
  const created_at = new Date().toISOString();
  const status = 'open';
  const stmt = db.prepare("INSERT INTO tickets (title,description,priority,requester,status,created_at) VALUES (?,?,?,?,?,?)");
  stmt.run(title,description,priority || 'low', requester || 'anonymous', status, created_at, function(err){
    if(err) return res.status(500).json({error:err.message});
    const id = this.lastID;
    db.get("SELECT * FROM tickets WHERE id = ?", [id], (err,row)=>{
      if(err) return res.status(500).json({error:err.message});
      res.status(201).json(row);
    });
  });
});

app.get('/tickets/:id', (req,res)=>{
  const id = req.params.id;
  db.get("SELECT * FROM tickets WHERE id = ?", [id], (err,row)=>{
    if(err) return res.status(500).json({error:err.message});
    if(!row) return res.status(404).json({error:'not found'});
    db.all("SELECT * FROM comments WHERE ticket_id = ? ORDER BY created_at ASC", [id], (err,comments)=>{
      if(err) return res.status(500).json({error:err.message});
      row.comments = comments;
      res.json(row);
    });
  });
});

app.put('/tickets/:id', (req,res)=>{
  const id = req.params.id;
  const {status, assignee} = req.body;
  db.run("UPDATE tickets SET status = COALESCE(?, status), assignee = COALESCE(?, assignee) WHERE id = ?", [status, assignee, id], function(err){
    if(err) return res.status(500).json({error:err.message});
    db.get("SELECT * FROM tickets WHERE id = ?", [id], (err,row)=>{
      if(err) return res.status(500).json({error:err.message});
      res.json(row);
    });
  });
});

app.delete('/tickets/:id', (req,res)=>{
  const id = req.params.id;
  db.run("DELETE FROM tickets WHERE id = ?", [id], function(err){
    if(err) return res.status(500).json({error:err.message});
    res.json({deleted: this.changes});
  });
});

// Comments
app.post('/tickets/:id/comments', (req,res)=>{
  const ticket_id = req.params.id;
  const {author, text} = req.body;
  const created_at = new Date().toISOString();
  const stmt = db.prepare("INSERT INTO comments (ticket_id,author,text,created_at) VALUES (?,?,?,?)");
  stmt.run(ticket_id, author || 'anonymous', text || '', created_at, function(err){
    if(err) return res.status(500).json({error:err.message});
    db.get("SELECT * FROM comments WHERE id = ?", [this.lastID], (err,row)=>{
      if(err) return res.status(500).json({error:err.message});
      res.status(201).json(row);
    });
  });
});

// Serve static frontend when deployed together (optional)
app.use('/', express.static(path.join(__dirname, '../frontend')));

app.listen(PORT, ()=> console.log('Server running on port', PORT));
