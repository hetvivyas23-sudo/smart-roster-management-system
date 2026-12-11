const express = require("express");

const Leave = require("../models/Leave");

const {
  regenerateAffectedRosters
} = require("../services/autoRegenerationService");

const router = express.Router();

// Run regeneration after a successful leave change
async function runRegeneration(previousLeave, updatedLeave) {
  try {
    return await regenerateAffectedRosters(
      previousLeave,
      updatedLeave
    );
  } catch (error) {
    return {
      triggered: true,
      failed: true,
      message:
        "Leave saved, but roster regeneration failed.",
      error: error.message
    };
  }
}

// GET all leave records
router.get("/", async (req, res) => {
  try {
    const filters = {};

    if (req.query.employee) {
      filters.employee = req.query.employee;
    }

    if (req.query.status) {
      filters.status = req.query.status;
    }

    if (req.query.leaveType) {
      filters.leaveType = req.query.leaveType;
    }

    const leaves = await Leave.find(filters)
      .populate({
        path: "employee",
        populate: {
          path: "pod"
        }
      })
      .sort({ startDate: 1 });

    res.status(200).json(leaves);

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// GET single leave record
router.get("/:id", async (req, res) => {
  try {
    const leave = await Leave.findById(
      req.params.id
    ).populate({
      path: "employee",
      populate: {
        path: "pod"
      }
    });

    if (!leave) {
      return res.status(404).json({
        message: "Leave record not found"
      });
    }

    res.status(200).json(leave);

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// POST create leave
router.post("/", async (req, res) => {
  try {
    const leave = await Leave.create({
      employee: req.body.employee,
      leaveType: req.body.leaveType,
      startDate: req.body.startDate,
      endDate: req.body.endDate,
      reason: req.body.reason,
      status: req.body.status || "Pending"
    });

    // Automatically regenerate affected rosters
    const regeneration = await runRegeneration(
      null,
      leave.toObject()
    );

    res.status(201).json({
      message: "Leave created successfully",
      leave,
      regeneration
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// PUT update leave
router.put("/:id", async (req, res) => {
  try {
    const leave = await Leave.findById(
      req.params.id
    );

    if (!leave) {
      return res.status(404).json({
        message: "Leave record not found"
      });
    }

    // Store previous leave details
    const previousLeave = leave.toObject();

    // Allowed update fields
    const allowedFields = [
      "employee",
      "leaveType",
      "startDate",
      "endDate",
      "reason",
      "status"
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        leave[field] = req.body[field];
      }
    }

    // Save with schema validation
    await leave.save();

    // Check previous and updated availability
    const regeneration = await runRegeneration(
      previousLeave,
      leave.toObject()
    );

    res.status(200).json({
      message: "Leave updated successfully",
      leave,
      regeneration
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

// DELETE leave
router.delete("/:id", async (req, res) => {
  try {
    const leave = await Leave.findById(
      req.params.id
    );

    if (!leave) {
      return res.status(404).json({
        message: "Leave record not found"
      });
    }

    // Store details before deleting
    const previousLeave = leave.toObject();

    await leave.deleteOne();

    // Restore scheduling availability if applicable
    const regeneration = await runRegeneration(
      previousLeave,
      null
    );

    res.status(200).json({
      message: "Leave deleted successfully",
      regeneration
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});

module.exports = router;