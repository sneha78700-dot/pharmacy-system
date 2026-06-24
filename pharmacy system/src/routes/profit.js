const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// Profit Report API
router.get("/", async (req, res) => {
  try {
    // Get profit data from invoices and medicines tables
    const [rows] = await pool.execute(`
      SELECT 
        i.id AS invoice_no,
        i.medicine AS medicine_name,
        i.quantity AS qty_sold,
        i.total AS total_sales,
        m.price AS purchase_price,
        i.total AS sale_price,
        (i.total - (m.price * i.quantity)) AS profit
      FROM invoices i
      LEFT JOIN medicines m ON i.medicine_id = m.serial_no
      WHERE i.status = 'Paid'
      ORDER BY i.id DESC
    `);

    // Calculate summary
    let totalSales = 0, totalPurchases = 0, totalProfit = 0;
    rows.forEach(r => {
      totalSales += Number(r.total_sales);
      totalPurchases += Number(r.purchase_price * r.qty_sold);
      totalProfit += Number(r.profit);
    });

    const profitMargin = totalSales > 0 ? 
      ((totalProfit / totalSales) * 100).toFixed(2) : 0;

    res.json({
      summary: {
        totalSales,
        totalPurchases,
        totalProfit,
        profitMargin
      },
      details: rows
    });

  } catch (err) {
    console.error("❌ Profit report error:", err);
    res.status(500).json({ error: "Failed to generate profit report" });
  }
});

module.exports = router;
