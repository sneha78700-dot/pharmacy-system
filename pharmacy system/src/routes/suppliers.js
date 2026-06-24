const express = require("express");
const router = express.Router();
const pool = require("../config/database");
const nodemailer = require("nodemailer");

// 📌 Add supplier + send request mail
router.post("/add", async (req, res) => {
  console.log("📩 Received data:", req.body);
  try {
    const { name, email, item, quantity } = req.body;

    if (!name || !email || !item || !quantity) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // Save to DB
    const [result] = await pool.execute(
      "INSERT INTO suppliers (name, email, item, quantity, status) VALUES (?, ?, ?, ?, 'Pending')",
      [name, email, item, quantity]
    );

    console.log("✅ Inserted supplier ID:", result.insertId);

    // Mail transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Mail content
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: "New Supply Request - Pharmacy System",
      html: `
        <h2>Dear ${name},</h2>
        <p>We would like to request the following items:</p>
        <table border="1" cellpadding="5" cellspacing="0">
          <tr><th>Item</th><th>Quantity</th></tr>
          <tr><td>${item}</td><td>${quantity}</td></tr>
        </table>
        <p>Please deliver at the earliest convenience.</p>
        <p>Regards,<br/>Pharmacy Management Team</p>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log("📧 Mail sent to:", email);

    res.json({ message: "Supplier added & email sent successfully" });
  } catch (err) {
    console.error("❌ Error in /suppliers/add:", err);
    res.status(500).json({ error: "Failed to add supplier or send mail" });
  }
});

// 📌 Get all suppliers
router.get("/list", async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM suppliers ORDER BY id DESC");
    res.json(rows);
  } catch (err) {
    console.error("❌ Error in /suppliers/list:", err);
    res.status(500).json({ error: "Failed to fetch suppliers" });
  }
});

// 📌 Delete supplier
router.delete("/delete/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.execute("DELETE FROM suppliers WHERE id = ?", [id]);
    res.json({ message: "Supplier deleted successfully" });
  } catch (err) {
    console.error("❌ Error in /suppliers/delete:", err);
    res.status(500).json({ error: "Failed to delete supplier" });
  }
});

// Mark supplier request as received & move to medicines + purchase_history
router.put("/receive/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { capacity, price, expiry } = req.body;

    // ✅ Supplier ka data nikaal lo
    const [rows] = await pool.execute("SELECT * FROM suppliers WHERE id = ?", [id]);
    if (rows.length === 0) return res.status(404).json({ error: "Supplier not found" });

    const supplier = rows[0];

    // ✅ Medicine add karo
    await pool.execute(
      "INSERT INTO medicines (medicine_name, capacity, expiry_date, price, stock, supplier) VALUES (?, ?, ?, ?, ?, ?)",
      [supplier.item, capacity, expiry, price, supplier.quantity, supplier.name]
    );

    // ✅ Supplier status update
    await pool.execute("UPDATE suppliers SET status = 'Received' WHERE id = ?", [id]);

    // ✅ Purchase history me insert
    const amount = price * supplier.quantity;
    const today = new Date().toISOString().split("T")[0]; // yyyy-mm-dd format

    await pool.execute(
      "INSERT INTO purchase_history (supplier_name, medicine_name, quantity, amount, purchase_date, status) VALUES (?, ?, ?, ?, ?, ?)",
      [supplier.name, supplier.item, supplier.quantity, amount, today, "Received"]
    );

    res.json({ message: "Supplier received, medicine added & purchase history updated" });
  } catch (err) {
    console.error("❌ Error in /supplier/receive:", err);
    res.status(500).json({ error: "Failed to complete receive process" });
  }
});

router.get("/lowstock", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        m.serial_no, 
        m.medicine_name, 
        COALESCE(m.stock, 0) AS stock,
        m.supplier,
        CASE
          WHEN m.stock <= 0 THEN 'Out of Stock'
          WHEN m.stock <= 10 THEN 'Low Stock'
        END AS status
      FROM medicines m
      WHERE m.stock <= 10
      ORDER BY m.stock ASC, m.medicine_name
    `);

    res.json(rows);
  } catch (err) {
    console.error("Error in /lowstock:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


module.exports = router;
