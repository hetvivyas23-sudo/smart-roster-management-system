const mongoose = require("mongoose");
require("dotenv").config();

const Employee = require("../models/Employee");
const Assignment = require("../models/Assignment");

async function updatePreferences() {

  try {

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Atlas connected successfully");

    const employees = await Employee.find({
      isActive: true
    }).sort({ employeeId: 1 });

    const assignments = await Assignment.find({
      isActive: true
    });

    const preferredDays = [
      "Monday",
      "Wednesday",
      "Friday",
      "Saturday",
      "Sunday"
    ];

    let updatedCount = 0;

    for (let i = 0; i < employees.length; i++) {

      const employee = employees[i];

      const employeeAssignments = assignments.filter(
        item =>
          item.employee.toString() ===
          employee._id.toString()
      );

      const preferredDay = preferredDays[
        i % preferredDays.length
      ];

      // Configure sample preferences

      employee.preferences = {

        preferredWorkingDays:
          i % 2 === 0
            ? ["Monday", "Tuesday", "Wednesday"]
            : ["Thursday", "Friday"],

        preferredDaysOff:
          employee.weeklyOff.includes(preferredDay)
            ? []
            : [preferredDay],

        preferredShiftStart:
          i % 3 === 0 ? "12:00" : "09:00",

        preferredShiftEnd:
          i % 3 === 0 ? "20:00" : "18:00",

        preferredBrands:
          employeeAssignments.length > 0
            ? [employeeAssignments[0].brand]
            : [],

        preferredProcesses:
          employeeAssignments.length > 0
            ? [employeeAssignments[0].process]
            : []

      };

      // Avoid contradictory day preferences

      employee.preferences.preferredWorkingDays =
        employee.preferences.preferredWorkingDays.filter(
          day =>
            !employee.weeklyOff.includes(day) &&
            !employee.preferences.preferredDaysOff.includes(day)
        );

      await employee.save();

      updatedCount++;

      console.log(
        employee.employeeId +
        " - " +
        employee.name +
        " preferences updated"
      );
    }

    console.log("------------------------------");

    console.log("Employees updated:", updatedCount);

    console.log(
      "Employee preferences configured successfully"
    );

  } catch (error) {

    console.error("Error:", error.message);
    process.exitCode = 1;

  } finally {

    await mongoose.disconnect();

  }
}

updatePreferences();