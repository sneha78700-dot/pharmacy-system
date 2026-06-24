const express = require('express');
const router = express.Router();
const pool = require('../config/database'); // MySQL2 pool connection

// ✅ Helper: validate serial_no
function checkSerial(serial_no) {
  return serial_no !== undefined && serial_no !== null && serial_no !== '';
}

/* ========================================================
   GET /stock/list
   ➝ All medicines list (latest first)
======================================================== */
router.get('/list', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT serial_no, medicine_name, capacity, expiry_date, price, stock, supplier
       FROM medicines ORDER BY serial_no DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('❌ Error fetching stock list:', err);
    res.status(500).json({ error: 'Failed to fetch stock list' });
  }
});

/* ========================================================
   GET /stock/low?threshold=30
   ➝ Medicines below or equal to threshold
======================================================== */
router.get('/low', async (req, res) => {
  try {
    const threshold = parseInt(req.query.threshold || '30', 10);
    const [rows] = await pool.execute(
      `SELECT serial_no, medicine_name, capacity, expiry_date, price, stock, supplier
       FROM medicines WHERE stock <= ? ORDER BY stock ASC`,
      [threshold]
    );
    res.json(rows);
  } catch (err) {
    console.error('❌ Error fetching low stock:', err);
    res.status(500).json({ error: 'Failed to fetch low stock items' });
  }
});

/* ========================================================
   GET /stock/expired
   ➝ Medicines already expired
======================================================== */
router.get('/expired', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT serial_no, medicine_name, capacity, expiry_date, price, stock, supplier
       FROM medicines WHERE expiry_date < CURDATE() ORDER BY expiry_date ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error('❌ Error fetching expired items:', err);
    res.status(500).json({ error: 'Failed to fetch expired items' });
  }
});

/* ========================================================
   PUT /stock/adjust/:serial_no
   Body: { change: +10 } or { change: -5 }
   ➝ Adjust stock safely (no negative stock)
======================================================== */
router.put('/adjust/:serial_no', async (req, res) => {
  try {
    const { serial_no } = req.params;
    const change = Number(req.body.change);

    if (!checkSerial(serial_no) || Number.isNaN(change)) {
      return res.status(400).json({ error: 'serial_no and numeric change are required' });
    }

    console.log("➡️ Adjust request:", serial_no, "Change:", change);

    // Get current stock
    const [rows] = await pool.execute(
      'SELECT stock FROM medicines WHERE serial_no = ?',
      [Number(serial_no)]
    );
    if (rows.length === 0) {
      console.log("❌ Medicine not found for serial_no:", serial_no);
      return res.status(404).json({ error: 'Medicine not found' });
    }

    let newStock = Number(rows[0].stock) + change;
    if (newStock < 0) newStock = 0;

    await pool.execute(
      'UPDATE medicines SET stock = ? WHERE serial_no = ?',
      [newStock, Number(serial_no)]
    );

    console.log("✅ Updated stock:", newStock);

    res.json({ message: 'Stock adjusted', serial_no: Number(serial_no), newStock });
  } catch (err) {
    console.error('❌ Error adjusting stock:', err);
    res.status(500).json({ error: 'Failed to adjust stock' });
  }
});
/* ========================================================
   PUT /stock/update-expiry/:serial_no
   Body: { expiry_date: "YYYY-MM-DD" }
======================================================== */
router.put('/update-expiry/:serial_no', async (req, res) => {
  try {
    const { serial_no } = req.params;
    const { expiry_date } = req.body;

    if (!checkSerial(serial_no) || !expiry_date) {
      return res.status(400).json({ error: 'serial_no and expiry_date required' });
    }

    await pool.execute(
      'UPDATE medicines SET expiry_date = ? WHERE serial_no = ?',
      [expiry_date, serial_no]
    );

    res.json({ message: 'Expiry date updated', serial_no, expiry_date });
  } catch (err) {
    console.error('❌ Error updating expiry date:', err);
    res.status(500).json({ error: 'Failed to update expiry date' });
  }
});

/* ========================================================
   PUT /stock/mark-expired/:serial_no
   Body optional: { clearStock: true }
   ➝ Mark expired, optionally clear stock
======================================================== */
router.put('/mark-expired/:serial_no', async (req, res) => {
  try {
    const { serial_no } = req.params;
    const clearStock = req.body.clearStock === true;

    if (!checkSerial(serial_no)) {
      return res.status(400).json({ error: 'serial_no required' });
    }

    if (clearStock) {
      await pool.execute('UPDATE medicines SET stock = 0 WHERE serial_no = ?', [serial_no]);
    }

    res.json({ message: 'Medicine marked as expired', serial_no, cleared: clearStock });
  } catch (err) {
    console.error('❌ Error marking expired:', err);
    res.status(500).json({ error: 'Failed to mark expired' });
  }
});

/* ========================================================
   DELETE /stock/delete/:serial_no
======================================================== */
router.delete('/delete/:serial_no', async (req, res) => {
  try {
    const { serial_no } = req.params;
    if (!checkSerial(serial_no)) {
      return res.status(400).json({ error: 'serial_no required' });
    }

    await pool.execute('DELETE FROM medicines WHERE serial_no = ?', [serial_no]);
    res.json({ message: 'Medicine deleted', serial_no });
  } catch (err) {
    console.error('❌ Error deleting medicine:', err);
    res.status(500).json({ error: 'Failed to delete medicine' });
  }
});

/* ========================================================
   POST /stock/import
   Body: { items: [{ medicine_name, capacity, expiry_date, price, stock, supplier }] }
======================================================== */
router.post('/import', async (req, res) => {
  try {
    const items = req.body.items;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items array required' });
    }

    const inserted = [];
    for (const it of items) {
      const {
        medicine_name,
        capacity = 'N/A',
        expiry_date = null,
        price = 0,
        stock = 0,
        supplier = null,
      } = it;

      const [result] = await pool.execute(
        `INSERT INTO medicines (medicine_name, capacity, expiry_date, price, stock, supplier)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [medicine_name, capacity, expiry_date, price, stock, supplier]
      );

      inserted.push({ serial_no: result.insertId, medicine_name });
    }

    res.json({ message: 'Import complete', count: inserted.length, inserted });
  } catch (err) {
    console.error('❌ Error importing items:', err);
    res.status(500).json({ error: 'Failed to import items' });
  }
});

/* ========================================================
   GET /stock/export
   ➝ Export all medicines as CSV
======================================================== */
router.get('/export', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT serial_no, medicine_name, capacity, expiry_date, price, stock, supplier
       FROM medicines ORDER BY serial_no DESC`
    );

    const headers = ['serial_no', 'medicine_name', 'capacity', 'expiry_date', 'price', 'stock', 'supplier'];
    const csv = [
      headers.join(','), // header row
      ...rows.map(r =>
        headers.map(h => {
          const v = r[h] === null || r[h] === undefined ? '' : String(r[h]);
          return `"${v.replace(/"/g, '""')}"`; // escape quotes
        }).join(',')
      )
    ].join('\n');

    res.setHeader('Content-disposition', 'attachment; filename=medicines.csv');
    res.setHeader('Content-Type', 'text/csv');
    res.status(200).send(csv);
  } catch (err) {
    console.error('❌ Error exporting CSV:', err);
    res.status(500).json({ error: 'Failed to export CSV' });
  }
});

module.exports = router;
