const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// Dashboard stats API
router.get("/stats", async (req, res) => {
  try {
    // 1. Total medicines
    const [medicines] = await pool.execute("SELECT COUNT(*) AS total FROM medicines");

    // 2. Suppliers
    const [suppliers] = await pool.execute("SELECT COUNT(*) AS total FROM suppliers");

    // 3. Expiry alerts (within 30 days)
    const [expiry] = await pool.execute(
      "SELECT COUNT(*) AS total FROM medicines WHERE expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)"
    );

    // 4. Low stock (<10)
    const [lowStock] = await pool.execute(
      "SELECT COUNT(*) AS total FROM medicines WHERE stock_remaining < 10"
    );

    // 5. Total invoices
    const [invoices] = await pool.execute("SELECT COUNT(*) AS total FROM invoices");

    // 6. Total expenses
    const [expenses] = await pool.execute("SELECT IFNULL(SUM(sale_price), 0) AS total FROM profit_data");

    // 7. Today’s sales
    const [sales] = await pool.execute(
      "SELECT IFNULL(SUM(total), 0) AS total FROM invoices WHERE DATE(created_at) = CURDATE()"
    );

    res.json({
      medicines: medicines[0].total,
      suppliers: suppliers[0].total,
      expiry: expiry[0].total,
      lowStock: lowStock[0].total,
      invoices: invoices[0].total,
      expenses: expenses[0].total,
      todaySales: sales[0].total,
    });
  } catch (err) {
    console.error("❌ Dashboard stats error:", err);
    res.status(500).json({ message: "Server error fetching dashboard stats" });
  }
});


module.exports = router;
