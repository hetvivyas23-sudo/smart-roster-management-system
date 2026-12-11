const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

// Import all database models
require("./models/Employee");
require("./models/Pod");
require("./models/Brand");
require("./models/Process");
require("./models/Assignment");
require("./models/WorkingRule");
require("./models/Leave");
require("./models/Holiday");
require("./models/Roster");

// Import all API routes
const employeeRoutes = require("./routes/employeeRoutes");
const podRoutes = require("./routes/podRoutes");
const brandRoutes = require("./routes/brandRoutes");
const processRoutes = require("./routes/processRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const workingRuleRoutes = require("./routes/workingRuleRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const holidayRoutes = require("./routes/holidayRoutes");
const rosterRoutes = require("./routes/rosterRoutes");

// Initialize Express application
const app = express();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json());

// Home API
app.get("/", (req, res) => {
  res.json({
    project: "Smart Roster Management System",
    status: "Backend is running successfully"
  });
});

// Register all REST APIs
app.use("/api/employees", employeeRoutes);
app.use("/api/pods", podRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/processes", processRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/working-rules", workingRuleRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/holidays", holidayRoutes);
app.use("/api/rosters", rosterRoutes);

// Handle invalid API endpoints
app.use((req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});

// Server port
const PORT = process.env.PORT || 5000;

// Connect MongoDB Atlas and start server
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Atlas connected successfully");
    console.log("All database models loaded successfully");
    console.log("All API route modules registered successfully");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`http://localhost:${PORT}`);
    });
  })
  .catch(error => {
    console.error("MongoDB connection failed:", error.message);
  });