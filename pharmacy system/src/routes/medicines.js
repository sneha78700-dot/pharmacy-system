// routes/medicines.js
const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// Get all medicines (for dropdown/list)
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.execute(
  "SELECT serial_no, medicine_name, capacity, expiry_date, price, stock, supplier FROM medicines"
    );
    res.json(rows);
  } catch (err) {
    console.error("❌ Error fetching medicines:", err);
    res.status(500).json({ error: "Failed to fetch medicines" });
  }
});

// Get all medicines (detailed list)
router.get("/list", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT serial_no, medicine_name, capacity, price, stock as stock_remaining FROM medicines WHERE stock > 0"
    );
    res.json(rows);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: "Failed to fetch medicines" });
  }
});

// Delete medicine
router.delete("/delete/:serial_no", async (req, res) => {
  try {
    const { serial_no } = req.params;
    await pool.execute("DELETE FROM medicines WHERE serial_no = ?", [serial_no]);
    res.json({ message: "Medicine deleted successfully" });
  } catch (err) {
    console.error("❌ Error deleting medicine:", err);
    res.status(500).json({ error: "Failed to delete medicine" });
  }
});

module.exports = router;
