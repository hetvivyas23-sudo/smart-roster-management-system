const express = require("express");
const Pod = require("../models/Pod");

const router = express.Router();

// GET: Retrieve all pods
router.get("/", async (req, res) => {
  try {
    const pods = await Pod.find()
      .populate("podLead")
      .sort({ podName: 1 });

    res.json(pods);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Retrieve a single pod
router.get("/:id", async (req, res) => {
  try {
    const pod = await Pod.findById(req.params.id)
      .populate("podLead");

    if (!pod) {
      return res.status(404).json({
        message: "Pod not found"
      });
    }

    res.json(pod);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST: Add a new pod
router.post("/", async (req, res) => {
  try {
    const pod = new Pod(req.body);
    await pod.save();

    res.status(201).json(pod);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT: Update a pod
router.put("/:id", async (req, res) => {
  try {
    const pod = await Pod.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!pod) {
      return res.status(404).json({
        message: "Pod not found"
      });
    }

    res.json(pod);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE: Deactivate a pod
router.delete("/:id", async (req, res) => {
  try {
    const pod = await Pod.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!pod) {
      return res.status(404).json({
        message: "Pod not found"
      });
    }

    res.json({
      message: "Pod deactivated successfully"
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;