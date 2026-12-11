const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { rateLimit } = require("express-rate-limit");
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

// Import manager authorization middleware
const managerAuth = require("./middleware/managerAuth");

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

app.disable("x-powered-by");

// Trust Render's reverse proxy
if (process.env.RENDER === "true") {
    app.set("trust proxy", 1);
}

// Allowed frontend URLs
const allowedOrigins = [
    "http://localhost:5173",
    ...(process.env.FRONTEND_URL || "")
        .split(",")
        .map(url => url.trim())
        .filter(Boolean)
];

// CORS configuration
app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(
            new Error("Origin not allowed by CORS")
        );
    },

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "X-Manager-Password"
    ]
}));

// General API rate limiter
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
        message: "Too many API requests. Please try again later."
    }
});

// Manager authorization rate limiter
const managerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    skip: req =>
        ["GET", "HEAD", "OPTIONS"].includes(req.method),

    skipSuccessfulRequests: true,

    requestWasSuccessful: (req, res) =>
        res.statusCode !== 401,

    message: {
        message: "Too many incorrect manager password attempts. Please try again after 15 minutes."
    }
});

// Apply rate limiting
app.use("/api", apiLimiter);
app.use("/api", managerLimiter);

// Parse JSON request body
app.use(express.json({ limit: "1mb" }));

// Home API
app.get("/", (req, res) => {
    res.json({
        project: "Smart Roster Management System",
        status: "Backend is running successfully"
    });
});

// Protect API modification requests
app.use("/api", managerAuth);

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

// Global error handler
app.use((error, req, res, next) => {
    console.error(error.message);

    if (error.message === "Origin not allowed by CORS") {
        return res.status(403).json({
            message: "Frontend origin is not allowed."
        });
    }

    if (error.status === 400 || error.status === 413) {
        return res.status(error.status).json({
            message: "Invalid or oversized request body."
        });
    }

    res.status(500).json({
        message: "Internal server error"
    });
});

// Dynamic server port
const PORT = process.env.PORT || 5000;

// Connect MongoDB Atlas and start server
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Atlas connected successfully");
        console.log("All database models loaded successfully");
        console.log("All API route modules registered successfully");

        if (process.env.MANAGER_PASSWORD) {
            console.log("Manager authorization enabled");
        } else {
            console.warn(
                "Manager password not configured. API modifications are blocked."
            );
        }

        console.log("API rate limiting enabled");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`http://localhost:${PORT}`);
        });
    })
    .catch(error => {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    });