const express = require("express");
const router = express.Router();
const pool = require("../config/database");

router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        serial_no AS id,
        medicine_name,
        supplier,
        price,
        stock AS stock_remaining,
        (COALESCE(stock, 0) * COALESCE(price, 0)) as total_value,
        CASE
          WHEN stock <= 0 THEN 'out_of_stock'
          WHEN stock <= 10 THEN 'low'
          WHEN stock <= 50 THEN 'medium'
          ELSE 'high'
        END AS stock_status
      FROM medicines
      ORDER BY stock ASC, medicine_name
    `);

    // Calculate summary with proper number conversion
    const summary = rows.reduce((acc, row) => {
      acc.totalItems = rows.length;
      acc.totalStock += parseInt(row.stock_remaining) || 0;
      acc.totalValue += parseFloat(row.total_value) || 0;
      return acc;
    }, { totalItems: 0, totalStock: 0, totalValue: 0 });

    res.json({
      items: rows,
      summary: summary
    });

  } catch (err) {
    console.error("❌ Error fetching stock report:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

module.exports = router;
