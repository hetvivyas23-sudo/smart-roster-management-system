const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true
    },

    name: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      unique: true
    },

    role: {
      type: String,
      enum: ["Employee", "Pod Lead"],
      default: "Employee"
    },

    pod: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pod"
    },

    weeklyOffMode: {
      type: String,
      enum: ["Fixed", "Flexible"],
      default: "Fixed"
    },

    weeklyOff: {
      type: [String],
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
      ],
      default: ["Sunday"]
    },

    preferences: {
      preferredDaysOff: {
        type: [String],
        default: []
      },

      preferredWorkingDays: {
        type: [String],
        default: []
      },

      preferredShiftStart: {
        type: String,
        default: ""
      },

      preferredShiftEnd: {
        type: String,
        default: ""
      },

      preferredBrands: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Brand"
        }
      ],

      preferredProcesses: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Process"
        }
      ]
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "Employee",
  employeeSchema
);