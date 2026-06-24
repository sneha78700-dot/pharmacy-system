const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// Staff Dashboard Stats API
router.get("/stats", async (req, res) => {
  try {
    const [medicines] = await pool.execute(
      "SELECT COUNT(*) AS total FROM medicines"
    );

    const [lowStock] = await pool.execute(
      "SELECT COUNT(*) AS total FROM medicines WHERE stock_remaining < 10"
    );

    const [sales] = await pool.execute(
      "SELECT IFNULL(SUM(total), 0) AS total FROM invoices WHERE DATE(created_at) = CURDATE()"
    );

    const [expiry] = await pool.execute(
      "SELECT COUNT(*) AS total FROM medicines WHERE expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)"
    );

    res.json({
      medicines: medicines[0].total,
      lowStock: lowStock[0].total,
      todaySales: sales[0].total,
      expiryAlert: expiry[0].total,
    });
  } catch (err) {
    console.error("❌ Staff stats error:", err);
    res.status(500).json({ error: "Failed to fetch staff stats" });
  }
});

module.exports = router;
