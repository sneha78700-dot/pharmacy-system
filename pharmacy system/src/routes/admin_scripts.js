const express = require('express');
const router = express.Router();

// Example admin endpoint
router.get('/dashboard', (req, res) => {
  res.json({ message: 'Admin Dashboard API' });
});

router.post('/add-user', (req, res) => {
  const { name, role } = req.body;
  res.json({ message: `User ${name} with role ${role} added!` });
});

// Yaha export karna jaruri hai
module.exports = router;
