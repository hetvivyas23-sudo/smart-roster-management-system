const express = require("express");
const WorkingRule = require("../models/WorkingRule");
const Brand = require("../models/Brand");
const Process = require("../models/Process");

const router = express.Router();

// Validate brand, process and staffing rules
async function validateRule(data) {
  const brand = await Brand.findById(data.brand);
  const process = await Process.findById(data.process);

  if (!brand || !brand.isActive) {
    throw new Error("Invalid or inactive brand");
  }

  if (!process || !process.isActive) {
    throw new Error("Invalid or inactive process");
  }

  const days = [
    "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday", "Sunday"
  ];

  if (
    !Array.isArray(data.workingDays) ||
    data.workingDays.length === 0 ||
    data.workingDays.some(day => !days.includes(day))
  ) {
    throw new Error("Invalid working days");
  }

  if (
    data.minimumStaff !== undefined &&
    (!Number.isInteger(data.minimumStaff) ||
      data.minimumStaff < 1)
  ) {
    throw new Error("Minimum staff must be a positive integer");
  }

  const dailyStaff = data.dailyMinimumStaff instanceof Map
    ? Object.fromEntries(data.dailyMinimumStaff)
    : data.dailyMinimumStaff || {};

  for (const [day, count] of Object.entries(dailyStaff)) {
    if (
      !days.includes(day) ||
      !data.workingDays.includes(day) ||
      !Number.isInteger(count) ||
      count < 1
    ) {
      throw new Error("Invalid daily staffing requirement");
    }
  }
}

// GET: Retrieve all working rules
router.get("/", async (req, res) => {
  try {
    const rules = await WorkingRule.find()
      .populate("brand")
      .populate("process");

    res.json(rules);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Retrieve a single working rule
router.get("/:id", async (req, res) => {
  try {
    const rule = await WorkingRule.findById(req.params.id)
      .populate("brand")
      .populate("process");

    if (!rule) {
      return res.status(404).json({
        message: "Working rule not found"
      });
    }

    res.json(rule);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST: Create a working rule
router.post("/", async (req, res) => {
  try {
    await validateRule(req.body);

    const rule = new WorkingRule(req.body);
    await rule.save();

    res.status(201).json(rule);
  } catch (error) {
    res.status(400).json({
      message: error.code === 11000
        ? "Working rule already exists"
        : error.message
    });
  }
});

// PUT: Update a working rule
router.put("/:id", async (req, res) => {
  try {
    const rule = await WorkingRule.findById(req.params.id);

    if (!rule) {
      return res.status(404).json({
        message: "Working rule not found"
      });
    }

    const updatedData = {
      ...rule.toObject(),
      ...req.body
    };

    await validateRule(updatedData);

    const updatedRule = await WorkingRule.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json(updatedRule);
  } catch (error) {
    res.status(400).json({
      message: error.code === 11000
        ? "Working rule already exists"
        : error.message
    });
  }
});

// DELETE: Deactivate a working rule
router.delete("/:id", async (req, res) => {
  try {
    const rule = await WorkingRule.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!rule) {
      return res.status(404).json({
        message: "Working rule not found"
      });
    }

    res.json({
      message: "Working rule deactivated successfully"
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;