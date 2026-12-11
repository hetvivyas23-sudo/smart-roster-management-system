const mongoose = require("mongoose");
require("dotenv").config();

const WorkingRule = require("../models/WorkingRule");
require("../models/Brand");
require("../models/Process");

async function updateShifts() {
  try {

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Atlas connected successfully");

    // Configure default shifts for existing rules
    const result = await WorkingRule.updateMany(
      {
        shiftStart: { $exists: false },
        shiftEnd: { $exists: false }
      },
      {
        $set: {
          shiftStart: "09:00",
          shiftEnd: "18:00",
          allowParallelWork: true
        }
      }
    );

    console.log(
      "Working rules updated:", result.modifiedCount
    );

    // Configure selected processes with different shifts
    const rules = await WorkingRule.find({
      isActive: true
    })
      .populate("brand")
      .populate("process")
      .sort({ _id: 1 });

    const selectedRule = rules.find(
      rule =>
        rule.brand?.brandName === "UrbanStyle" &&
        rule.process?.processName === "Customer Support"
    );

    if (selectedRule) {

      selectedRule.shiftStart = "12:00";
      selectedRule.shiftEnd = "20:00";
      selectedRule.allowParallelWork = false;

      await selectedRule.save();

      console.log("Special shift configured:");
      console.log("Brand:", selectedRule.brand.brandName);
      console.log("Process:", selectedRule.process.processName);
      console.log("Shift: 12:00 - 20:00");
      console.log("Parallel work: Not allowed");

    } else {
      console.log("Special working rule not found");
    }

    console.log("Shift configuration completed successfully");

  } catch (error) {

    console.error("Error:", error.message);
    process.exitCode = 1;

  } finally {

    await mongoose.disconnect();

  }
}

updateShifts();