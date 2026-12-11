const mongoose = require("mongoose");

const workingRuleSchema = new mongoose.Schema(
  {
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      required: true
    },

    process: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Process",
      required: true
    },

    workingDays: {
      type: [String],
      enum: [
        "Monday", "Tuesday", "Wednesday",
        "Thursday", "Friday", "Saturday", "Sunday"
      ],
      required: true
    },

    worksOnPublicHolidays: {
      type: Boolean,
      default: false
    },

    minimumStaff: {
      type: Number,
      required: true,
      min: 1,
      default: 1
    },

    dailyMinimumStaff: {
      type: Map,
      of: Number,
      default: {}
    },

    // Shift starting time
    shiftStart: {
      type: String,
      default: "09:00",
      match: /^([01]\d|2[0-3]):[0-5]\d$/
    },

    // Shift ending time
    shiftEnd: {
      type: String,
      default: "18:00",
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      validate: {
        validator: function (value) {
          return value !== this.shiftStart;
        },
        message: "Shift start and end cannot be the same"
      }
    },

    // Allow simultaneous work on compatible processes
    allowParallelWork: {
      type: Boolean,
      default: true
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

workingRuleSchema.index(
  { brand: 1, process: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "WorkingRule", workingRuleSchema
);