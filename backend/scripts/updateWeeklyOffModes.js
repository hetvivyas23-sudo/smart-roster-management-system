const mongoose = require("mongoose");
require("dotenv").config();

const Employee = require("../models/Employee");

async function updateWeeklyOffModes() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");

    const flexibleEmployeeIds = [
      "EMP021",
      "EMP022",
      "EMP023",
      "EMP024",
      "EMP025",
      "EMP026",
      "EMP027",
      "EMP028",
      "EMP029",
      "EMP030"
    ];

    const result = await Employee.updateMany(
      {
        employeeId: { $in: flexibleEmployeeIds },
        isActive: true
      },
      {
        $set: {
          weeklyOffMode: "Flexible",
          weeklyOff: []
        }
      }
    );

    const fixedEmployees = await Employee.countDocuments({
      isActive: true,
      $or: [
        { weeklyOffMode: "Fixed" },
        { weeklyOffMode: { $exists: false } }
      ]
    });

    const flexibleEmployees = await Employee.countDocuments({
      isActive: true,
      weeklyOffMode: "Flexible"
    });

    const totalEmployees = await Employee.countDocuments({
      isActive: true
    });

    console.log("\nWeekly Off Configuration Completed");
    console.log("-----------------------------------");
    console.log("Matched Employees:", result.matchedCount);
    console.log("Updated Employees:", result.modifiedCount);
    console.log("Total Employees:", totalEmployees);
    console.log("Fixed Weekly Off Employees:", fixedEmployees);
    console.log("Flexible Weekly Off Employees:", flexibleEmployees);

  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

updateWeeklyOffModes();