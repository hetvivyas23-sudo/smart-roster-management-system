const express = require("express");
const Holiday = require("../models/Holiday");

const router = express.Router();

// GET: Retrieve all holidays
router.get("/", async (req, res) => {
  try {
    const holidays = await Holiday.find()
      .sort({ date: 1 });

    res.json(holidays);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Retrieve a single holiday
router.get("/:id", async (req, res) => {
  try {
    const holiday = await Holiday.findById(req.params.id);

    if (!holiday) {
      return res.status(404).json({
        message: "Holiday not found"
      });
    }

    res.json(holiday);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Normalize holiday date
function normalizeDate(value) {
  const date = new Date(value);

  if (!value || isNaN(date.getTime())) {
    throw new Error("Invalid holiday date");
  }

  date.setUTCHours(0, 0, 0, 0);
  return date;
}

// POST: Add a public holiday
router.post("/", async (req, res) => {
  try {
    const holiday = new Holiday({
      ...req.body,
      date: normalizeDate(req.body.date)
    });

    await holiday.save();

    res.status(201).json(holiday);
  } catch (error) {
    res.status(400).json({
      message: error.code === 11000
        ? "Holiday already exists on this date"
        : error.message
    });
  }
});

// PUT: Update a holiday
router.put("/:id", async (req, res) => {
  try {
    const holiday = await Holiday.findById(req.params.id);

    if (!holiday) {
      return res.status(404).json({
        message: "Holiday not found"
      });
    }

    const allowedFields = [
      "holidayName",
      "description",
      "isActive"
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        holiday[field] = req.body[field];
      }
    });

    if (req.body.date !== undefined) {
      holiday.date = normalizeDate(req.body.date);
    }

    await holiday.save();

    res.json(holiday);
  } catch (error) {
    res.status(400).json({
      message: error.code === 11000
        ? "Holiday already exists on this date"
        : error.message
    });
  }
});

// DELETE: Deactivate a holiday
router.delete("/:id", async (req, res) => {
  try {
    const holiday = await Holiday.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!holiday) {
      return res.status(404).json({
        message: "Holiday not found"
      });
    }

    res.json({
      message: "Holiday deactivated successfully"
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;