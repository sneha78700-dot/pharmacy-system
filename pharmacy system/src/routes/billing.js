const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// ========================
// Save Invoice (with medicine name also saved)
// ========================
router.post("/add", async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const { customer, medicine_id, quantity, discount = 0 } = req.body;

    // Check current stock
    const [stockCheck] = await connection.execute(
      "SELECT stock, medicine_name, price FROM medicines WHERE serial_no = ?",
      [medicine_id]
    );

    if (stockCheck.length === 0) {
      throw new Error("Medicine not found");
    }

    if (stockCheck[0].stock < quantity) {
      throw new Error(`Insufficient stock. Available: ${stockCheck[0].stock}`);
    }

    // Update stock immediately
    await connection.execute(
      "UPDATE medicines SET stock = stock - ? WHERE serial_no = ?",
      [quantity, medicine_id]
    );

    // Calculate total with discount
    const total = (stockCheck[0].price * quantity) * (1 - discount/100);

    // Create invoice with status = 'Paid'
    const [result] = await connection.execute(
      `INSERT INTO invoices (customer, medicine_id, medicine, quantity, discount, total, status) 
       VALUES (?, ?, ?, ?, ?, ?, 'Paid')`,
      [
        customer,
        medicine_id,
        stockCheck[0].medicine_name,
        quantity,
        discount,
        total
      ]
    );

    await connection.commit();
    
    // Return updated stock information
    const newStock = stockCheck[0].stock - quantity;
    res.json({ 
      success: true, 
      invoice_id: result.insertId,
      remaining_stock: newStock,
      medicine_name: stockCheck[0].medicine_name,
      status: 'Paid'
    });

  } catch (err) {
    await connection.rollback();
    console.error("❌ Billing error:", err);
    res.status(400).json({ error: err.message });
  } finally {
    connection.release();
  }
});

// ========================
// Get All Invoices
// ========================
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, customer, medicine, quantity, discount, tax, total, status, created_at
       FROM invoices
       ORDER BY id DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error("❌ Error fetching invoices:", err);
    res.status(500).json({ error: "Database error" });
  }
});

// ========================
// Get Medicine List (for dropdown in billing page)
// ========================
router.get("/medicines", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      "SELECT serial_no AS id, medicine_name, capacity, price, stock_remaining FROM medicines WHERE stock_remaining > 0"
    );
    res.json(rows);
  } catch (err) {
    console.error("❌ Error fetching medicines:", err);
    res.status(500).json({ error: "Database error" });
  }
});

module.exports = router;
