
const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// Sales Report API
router.get("/sales-summary", async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        COALESCE(SUM(total), 0) AS totalRevenue,
        COUNT(*) AS totalInvoices
      FROM invoices
    `);

    res.json({
      totalRevenue: rows[0].totalRevenue,
      totalInvoices: rows[0].totalInvoices
    });
  } catch (err) {
    console.error("❌ Error fetching sales summary:", err);
    res.status(500).json({ error: "Database error" });
  }
});
// Sales Records with filters
router.get("/sales-records", async (req, res) => {
  try {
    const { from, to, customer } = req.query;

    let query = "SELECT id, customer, total, created_at, status FROM invoices WHERE 1=1";
    let params = [];

    if (from) {
      query += " AND DATE(created_at) >= ?";
      params.push(from);
    }
    if (to) {
      query += " AND DATE(created_at) <= ?";
      params.push(to);
    }
    if (customer && customer.trim() !== "") {
      query += " AND customer LIKE ?";
      params.push(`%${customer}%`);
    }

    query += " ORDER BY created_at DESC";

    const [rows] = await pool.execute(query, params);
    res.json(rows);
  } catch (err) {
    console.error("❌ Error fetching sales records:", err);
    res.status(500).json({ error: "Database error" });
  }
});


module.exports = router;
