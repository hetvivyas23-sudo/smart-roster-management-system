const mongoose = require("mongoose");

const rosterSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },

    date: {
      type: Date,
      required: true
    },

    status: {
      type: String,
      enum: [
        "Working",
        "Weekly Off",
        "Public Holiday",
        "Planned Leave",
        "Comp Off",
        "Unavailable"
      ],
      required: true
    },

    assignments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Assignment"
      }
    ],

    isManuallyEdited: {
      type: Boolean,
      default: false
    },

    remarks: {
      type: String,
      default: ""
    },

    publicationStatus: {
      type: String,
      enum: ["Draft", "Published"],
      default: "Draft"
    }
  },
  { timestamps: true }
);

rosterSchema.index(
  { employee: 1, date: 1 },
  { unique: true }
);

module.exports = mongoose.model("Roster", rosterSchema);