const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// 📌 Get all purchase history
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM purchase_history ORDER BY purchase_id DESC");
    res.json(rows);
  } catch (err) {
    console.error("❌ Error fetching purchase history:", err);
    res.status(500).json({ error: "Failed to fetch purchase history" });
  }
});

// 📌 Add new purchase (when supplier marked as received)
router.post("/add", async (req, res) => {
  try {
    const { supplier_name, medicine_name, quantity, amount, purchase_date, status } = req.body;

    await pool.execute(
      `INSERT INTO purchase_history 
       (supplier_name, medicine_name, quantity, amount, purchase_date, status) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [supplier_name, medicine_name, quantity, amount, purchase_date, status || "Pending"]
    );

    res.json({ message: "Purchase record added successfully" });
  } catch (err) {
    console.error("❌ Error adding purchase:", err);
    res.status(500).json({ error: "Failed to add purchase" });
  }
});

module.exports = router;
