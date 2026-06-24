// src/routes/activityLog.js
const express = require("express");
const db = require("../config/database");

const router = express.Router();

// -------------------- LOGIN ACTIVITY INSERT --------------------
async function addLoginActivity(email, role) {
  try {
    await db.execute(
      "INSERT INTO activity_logs (email, role, action, login_time) VALUES (?, ?, 'login', NOW())",
      [email, role]
    );
  } catch (err) {
    console.error("❌ Error inserting login activity:", err);
  }
}

// -------------------- GET ALL ACTIVITIES --------------------
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, email, role, action, login_time
       FROM activity_logs
       ORDER BY login_time DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error("❌ Error fetching activity log:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// -------------------- DELETE ACTIVITY --------------------
router.delete("/delete/:id", async (req, res) => {
    try {
        const { id } = req.params;
        await db.execute("DELETE FROM activity_logs WHERE id = ?", [id]);
        res.json({ message: "Activity deleted successfully" });
    } catch (err) {
        console.error("❌ Error deleting activity:", err);
        res.status(500).json({ message: "Server error" });
    }
});


module.exports = { router, addLoginActivity };