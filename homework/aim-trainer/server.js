// server.js
const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 連接 SQLite 資料庫（若檔案不存在會自動建立）
const db = new sqlite3.Database('./leaderboard.db', (err) => {
    if (err) {
        console.error('資料庫連線失敗:', err.message);
    } else {
        console.log('已成功連接 SQLite 資料庫');
    }
});

// 初始化資料表
db.run(`
    CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        score INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// 取得排行榜 (回傳前 10 名)
app.get('/api/leaderboard', (req, res) => {
    const sql = `SELECT name, score FROM scores ORDER BY score DESC LIMIT 10`;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: '無法讀取排行榜' });
        }
        res.json(rows);
    });
});

// 上傳新分數
app.post('/api/score', (req, res) => {
    const { name, score } = req.body;

    if (!name || typeof score !== 'number') {
        return res.status(400).json({ error: '無效的資料格式' });
    }

    const safeName = name.trim().substring(0, 12) || 'Anonymous';
    // 使用參數化查詢 (?) 防止 SQL Injection
    const sql = `INSERT INTO scores (name, score) VALUES (?, ?)`;

    db.run(sql, [safeName, score], function (err) {
        if (err) {
            return res.status(500).json({ error: '無法儲存分數' });
        }
        res.json({ success: true, id: this.lastID });
    });
});

app.listen(PORT, () => {
    console.log(`遊戲伺服器已啟動: http://localhost:${PORT}`);
});
