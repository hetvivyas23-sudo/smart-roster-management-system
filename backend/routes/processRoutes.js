const express = require("express");
const Process = require("../models/Process");

const router = express.Router();

// GET: Retrieve all processes
router.get("/", async (req, res) => {
  try {
    const processes = await Process.find()
      .sort({ processName: 1 });

    res.json(processes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Retrieve a single process
router.get("/:id", async (req, res) => {
  try {
    const process = await Process.findById(req.params.id);

    if (!process) {
      return res.status(404).json({
        message: "Process not found"
      });
    }

    res.json(process);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST: Add a new process
router.post("/", async (req, res) => {
  try {
    const process = new Process(req.body);
    await process.save();

    res.status(201).json(process);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT: Update a process
router.put("/:id", async (req, res) => {
  try {
    const process = await Process.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!process) {
      return res.status(404).json({
        message: "Process not found"
      });
    }

    res.json(process);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE: Deactivate a process
router.delete("/:id", async (req, res) => {
  try {
    const process = await Process.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!process) {
      return res.status(404).json({
        message: "Process not found"
      });
    }

    res.json({
      message: "Process deactivated successfully"
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;