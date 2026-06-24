const express = require('express');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();

// -------------------- Middlewares --------------------
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// -------------------- DB Connection --------------------
const pool = require("./src/config/database");

// -------------------- Routes Import --------------------
const authRoutes = require('./src/routes/authRoutes');
const adminScripts = require('./src/routes/admin_scripts'); 
const billingRoutes = require('./src/routes/billing');
const supplierRoutes = require('./src/routes/suppliers');
const medicineRoutes = require("./src/routes/medicines");
const purchaseRoutes = require("./src/routes/purchase");
const stockRoutes = require('./src/routes/stock');
const reportRoutes = require("./src/routes/report");
const stockReportRoutes = require("./src/routes/stockreport");
const profitRoutes = require('./src/routes/profit');
const dashboardRoutes = require("./src/routes/dashboard");
const staffDashboardRoutes = require("./src/routes/staff_dashboard");


// -------------------- API Routes --------------------
app.use('/api', authRoutes);
app.use('/admin', adminScripts);
app.use('/billing', billingRoutes);
app.use('/suppliers', supplierRoutes);
app.use("/medicines", medicineRoutes);
app.use("/api/medicines", medicineRoutes); // Add this alternative route
app.use("/purchase", purchaseRoutes);
app.use('/stock', stockRoutes);
app.use("/report", reportRoutes);
app.use('/stockreport', stockReportRoutes);
app.use("/profitreport", profitRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/staff", staffDashboardRoutes);

const { router: activityLogRouter, addLoginActivity, addLogoutActivity } = require("./src/routes/activityLog");
app.use("/api/activity", activityLogRouter);
app.post("/api/login", async (req, res) => {
    const { email, role } = req.body;
    await addLoginActivity(email, role);
    res.json({ message: "Login successful" });
});

// ✅ Logout ke time activity update karna
app.post("/api/logout", async (req, res) => {
    const { email } = req.body;
    await addLogoutActivity(email);
    res.json({ message: "Logout successful" });
});

// Example medicine add route (sirf demo ke liye)
app.post("/api/medicine/add", async (req, res) => {
    const { username, medicine, qty } = req.body;
    await addActivity(username, "Add Medicine", `Added ${medicine} (Qty: ${qty})`);
    res.json({ message: "Medicine added & activity logged" });
});

// -------------------- Public Folder --------------------
app.use(express.static(path.join(__dirname, 'public')));

// -------------------- Catch-all Route --------------------
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// -------------------- Start Server --------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`✅ Server running at http://localhost:${PORT}`);
});