
const express = require("express");
const Roster = require("../models/Roster");
const Assignment = require("../models/Assignment");

// Import services
const { generateRoster } = require(
  "../services/rosterGenerator"
);

const { validateRoster } = require(
  "../services/conflictValidator"
);

const { analyzeImpact } = require(
  "../services/impactAnalyzer"
);

// Import publication service
const {
  publishRoster,
  unpublishRoster,
  getPublicationStatus
} = require("../services/publicationService");

// Import conflict resolution service
const { suggestReplacements } = require(
  "../services/conflictResolutionService"
);

const router = express.Router();

// POST: Automatically generate monthly roster
router.post("/generate", async (req, res) => {
  try {

    const { month, year } = req.body;

    const result = await generateRoster(month, year);

    res.status(200).json(result);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// GET: Validate monthly roster
router.get("/validate", async (req, res) => {
  try {

    const { month, year } = req.query;

    const result = await validateRoster(month, year);

    res.status(200).json(result);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// GET: Suggest replacement employees
router.get("/suggest-replacements", async (req, res) => {
  try {

    const { date, brand, process } = req.query;

    if (
      typeof date !== "string" ||
      typeof brand !== "string" ||
      typeof process !== "string" ||
      !date.trim() ||
      !brand.trim() ||
      !process.trim()
    ) {
      return res.status(400).json({
        message: "Date, brand and process are required"
      });
    }

    const result = await suggestReplacements(
      date.trim(),
      brand.trim(),
      process.trim()
    );

    res.status(200).json(result);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// POST: Publish monthly roster
router.post("/publish", async (req, res) => {
  try {

    const { month, year } = req.body;

    const result = await publishRoster(month, year);

    if (!result.success) {

      return res.status(409).json(result);

    }

    res.status(200).json(result);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// POST: Unpublish monthly roster
router.post("/unpublish", async (req, res) => {
  try {

    const { month, year } = req.body;

    const result = await unpublishRoster(month, year);

    if (!result.success) {

      return res.status(404).json(result);

    }

    res.status(200).json(result);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// GET: Retrieve monthly publication status
router.get("/publication-status", async (req, res) => {
  try {

    const { month, year } = req.query;

    const result = await getPublicationStatus(
      month,
      year
    );

    res.status(200).json(result);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// POST: Create a single roster record
router.post("/", async (req, res) => {
  try {

    const roster = new Roster(req.body);

    // New records must start as Draft
    roster.publicationStatus = "Draft";

    await roster.save();

    res.status(201).json(roster);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// GET: Retrieve roster with optional filters
router.get("/", async (req, res) => {
  try {

    const {
      month,
      year,
      employee,
      pod,
      brand,
      process,
      publicationStatus
    } = req.query;

    const filter = {};

    // Filter by month and year
    if (month || year) {

      const m = Number(month);
      const y = Number(year);

      if (
        !Number.isInteger(m) ||
        m < 1 ||
        m > 12 ||
        !Number.isInteger(y) ||
        y < 2000 ||
        y > 2100
      ) {
        return res.status(400).json({
          message: "Invalid month or year"
        });
      }

      filter.date = {
        $gte: new Date(Date.UTC(y, m - 1, 1)),
        $lt: new Date(Date.UTC(y, m, 1))
      };
    }

    // Filter by employee
    if (employee) {
      filter.employee = employee;
    }

    // Filter by publication status
    if (publicationStatus) {

      if (
        !["Draft", "Published"].includes(
          publicationStatus
        )
      ) {
        return res.status(400).json({
          message: "Invalid publication status"
        });
      }

      filter.publicationStatus = publicationStatus;
    }

    // Filter by brand and process
    if (brand || process) {

      const assignmentFilter = {};

      if (brand) assignmentFilter.brand = brand;
      if (process) assignmentFilter.process = process;

      const assignments = await Assignment.find(
        assignmentFilter
      ).select("_id");

      filter.assignments = {
        $in: assignments.map(item => item._id)
      };
    }

    let rosters = await Roster.find(filter)
      .populate({
        path: "employee",
        populate: { path: "pod" }
      })
      .populate({
        path: "assignments",
        populate: [
          { path: "brand" },
          { path: "process" }
        ]
      })
      .sort({ date: 1 });

    // Filter by pod
    if (pod) {

      rosters = rosters.filter(
        item =>
          item.employee?.pod?._id.toString() === pod
      );

    }

    res.json(rosters);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// GET: Retrieve a single roster record
router.get("/:id", async (req, res) => {
  try {

    const roster = await Roster.findById(req.params.id)
      .populate("employee")
      .populate({
        path: "assignments",
        populate: [
          { path: "brand" },
          { path: "process" }
        ]
      });

    if (!roster) {

      return res.status(404).json({
        message: "Roster record not found"
      });

    }

    res.json(roster);

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

// PUT: Manually update an employee schedule
router.put("/:id", async (req, res) => {
  try {

    const roster = await Roster.findById(req.params.id);

    if (!roster) {

      return res.status(404).json({
        message: "Roster record not found"
      });

    }

    // Prevent direct editing of published records
    if (roster.publicationStatus === "Published") {

      return res.status(409).json({
        message:
          "Unpublish the monthly roster before editing."
      });

    }

    // 1. Preserve the original roster

    const oldRoster = roster.toObject();

    // 2. Apply manager changes

    if (req.body.status !== undefined) {
      roster.status = req.body.status;
    }

    if (req.body.remarks !== undefined) {
      roster.remarks = req.body.remarks;
    }

    if (req.body.assignments !== undefined) {
      roster.assignments = req.body.assignments;
    }

    // Remove assignments for non-working status

    if (roster.status !== "Working") {
      roster.assignments = [];
    }

    roster.isManuallyEdited = true;
    roster.publicationStatus = "Draft";

    // 3. Validate document before saving

    await roster.validate();

    // 4. Analyze impact before saving

    const impactAnalysis = await analyzeImpact(
      oldRoster,
      roster.toObject()
    );

    // 5. Save updated roster

    await roster.save();

    // 6. Automatically revalidate monthly roster

    const month = roster.date.getUTCMonth() + 1;
    const year = roster.date.getUTCFullYear();

    let validation;

    try {

      validation = await validateRoster(month, year);

    } catch (validationError) {

      return res.status(200).json({

        message: "Roster updated but validation failed",

        validationRequired: true,

        validationError: validationError.message,

        roster,

        impactAnalysis

      });

    }

    // 7. Return updated roster and impact details

    res.status(200).json({

      message:
        "Roster updated and revalidated successfully",

      validationRequired: false,

      roster,

      impactAnalysis,

      validation

    });

  } catch (error) {

    res.status(400).json({
      message: error.message
    });

  }
});

module.exports = router;
