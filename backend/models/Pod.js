const mongoose = require("mongoose");

const podSchema = new mongoose.Schema(
  {
    podName: {
      type: String,
      required: true,
      unique: true
    },

    podLead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee"
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Pod", podSchema);