// src/routes/authRoutes.js

const express = require('express');
const db = require('../config/database'); 

const router = express.Router();

// LOGIN API (/api/login)
router.post('/login', async (req, res) => {
    const { email, password, role } = req.body;
    if (!email || !password || !role) 
        return res.status(400).json({ message: 'Sabhi fields zaroori hain.' });
    
    try {
        const [rows] = await db.execute('SELECT * FROM users WHERE email = ? AND role = ?', [email, role]);
        if (rows.length === 0 || rows[0].password !== password) {
            return res.status(401).json({ message: 'Galat Email, Password ya Role.' });
        }

        // ✅ Activity log entry (login_time)
        await db.execute(
            "INSERT INTO activity_logs (email, role, action, login_time) VALUES (?, ?, 'login', NOW())",
            [email, role]
        );

        res.status(200).json({ message: 'Login Safal!', role: rows[0].role });
    } catch (error) {
        console.error('LOGIN API ERROR:', error);
        res.status(500).json({ message: 'Server mein samasya hai.' });
    }
});


// REGISTER API (/api/register)
router.post('/register', async (req, res) => {
    const { email, password, role } = req.body;
    if (!email || !password || !role) 
        return res.status(400).json({ message: 'Sabhi fields zaroori hain.' });

    try {
        const [existing] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(409).json({ message: 'Yeh email pehle se hi registered hai.' });
        }

        await db.execute('INSERT INTO users (email, password, role) VALUES (?, ?, ?)', [email, password, role]);
        res.status(201).json({ message: 'Registration safal! Ab aap login kar sakte hain.' });
    } catch (error) {
        console.error('REGISTER API ERROR:', error);
        res.status(500).json({ message: 'Server mein samasya hai.' });
    }
});
// Forgot Password Route
router.post("/forgot-password", async (req, res) => {
  const { email, newPassword } = req.body;

  try {
    const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Email not found!" });
    }

    // 🔹 Password update
    await db.execute("UPDATE users SET password = ? WHERE email = ?", [newPassword, email]);

    res.json({ message: "Password updated successfully!" });
  } catch (err) {
    console.error("❌ Error in forgot-password:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;