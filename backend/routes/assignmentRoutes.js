const express = require("express");
const Assignment = require("../models/Assignment");
const Employee = require("../models/Employee");
const Brand = require("../models/Brand");
const Process = require("../models/Process");

const router = express.Router();

// Validate employee, brand and process
async function validateAssignment(data) {
  const employee = await Employee.findById(data.employee);
  const brand = await Brand.findById(data.brand);
  const process = await Process.findById(data.process);

  if (!employee || !employee.isActive) {
    throw new Error("Invalid or inactive employee");
  }

  if (!brand || !brand.isActive) {
    throw new Error("Invalid or inactive brand");
  }

  if (!process || !process.isActive) {
    throw new Error("Invalid or inactive process");
  }
}

// GET: Retrieve all assignments
router.get("/", async (req, res) => {
  try {
    const assignments = await Assignment.find()
      .populate("employee")
      .populate("brand")
      .populate("process");

    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Retrieve a single assignment
router.get("/:id", async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate("employee")
      .populate("brand")
      .populate("process");

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    res.json(assignment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST: Create a new assignment
router.post("/", async (req, res) => {
  try {
    await validateAssignment(req.body);

    const assignment = new Assignment(req.body);
    await assignment.save();

    res.status(201).json(assignment);
  } catch (error) {
    res.status(400).json({
      message: error.code === 11000
        ? "Assignment already exists"
        : error.message
    });
  }
});

// PUT: Update an assignment
router.put("/:id", async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    const updatedData = {
      ...assignment.toObject(),
      ...req.body
    };

    await validateAssignment(updatedData);

    const updatedAssignment = await Assignment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json(updatedAssignment);
  } catch (error) {
    res.status(400).json({
      message: error.code === 11000
        ? "Assignment already exists"
        : error.message
    });
  }
});

// DELETE: Deactivate an assignment
router.delete("/:id", async (req, res) => {
  try {
    const assignment = await Assignment.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    res.json({
      message: "Assignment deactivated successfully"
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;