const mongoose = require("mongoose");

const processSchema = new mongoose.Schema(
  {
    processName: {
      type: String,
      required: true,
      unique: true
    },

    shortCode: {
      type: String,
      required: true,
      unique: true
    },

    description: {
      type: String
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Process", processSchema);