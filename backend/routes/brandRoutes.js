const express = require("express");
const Brand = require("../models/Brand");

const router = express.Router();

// GET: Retrieve all brands
router.get("/", async (req, res) => {
  try {
    const brands = await Brand.find()
      .sort({ brandName: 1 });

    res.json(brands);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Retrieve a single brand
router.get("/:id", async (req, res) => {
  try {
    const brand = await Brand.findById(req.params.id);

    if (!brand) {
      return res.status(404).json({
        message: "Brand not found"
      });
    }

    res.json(brand);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// POST: Add a new brand
router.post("/", async (req, res) => {
  try {
    const brand = new Brand(req.body);
    await brand.save();

    res.status(201).json(brand);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT: Update a brand
router.put("/:id", async (req, res) => {
  try {
    const brand = await Brand.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!brand) {
      return res.status(404).json({
        message: "Brand not found"
      });
    }

    res.json(brand);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE: Deactivate a brand
router.delete("/:id", async (req, res) => {
  try {
    const brand = await Brand.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!brand) {
      return res.status(404).json({
        message: "Brand not found"
      });
    }

    res.json({
      message: "Brand deactivated successfully"
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;