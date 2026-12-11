const mongoose = require("mongoose");
require("dotenv").config();

const Employee = require("../models/Employee");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const Assignment = require("../models/Assignment");
const WorkingRule = require("../models/WorkingRule");

async function updateCrossBrandAssignments() {

  try {

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Atlas connected successfully");

    // Select employee

    const employee = await Employee.findOne({
      employeeId: "EMP021",
      isActive: true
    });

    // Select additional brand

    const brand = await Brand.findOne({
      brandName: "GlowCare",
      isActive: true
    });

    // Select process

    const selectedProcess = await Process.findOne({
      processName: "Customer Support",
      isActive: true
    });

    if (!employee || !brand || !selectedProcess) {

      throw new Error(
        "Employee, brand or process not found"
      );

    }

    // Verify working rule

    const rule = await WorkingRule.findOne({
      brand: brand._id,
      process: selectedProcess._id,
      isActive: true
    });

    if (!rule) {

      throw new Error("Working rule not found");

    }

    if (rule.allowParallelWork === false) {

      throw new Error(
        "Selected process does not allow parallel work"
      );

    }

    // Create additional assignment without duplicates

    await Assignment.findOneAndUpdate(
      {
        employee: employee._id,
        brand: brand._id,
        process: selectedProcess._id
      },
      {
        $set: {
          isActive: true
        }
      },
      {
        upsert: true,
        runValidators: true,
        returnDocument: "after"
      }
    );

    console.log("------------------------------");

    console.log("Cross-brand assignment configured");

    console.log("Employee:", employee.name);

    console.log("Employee ID:", employee.employeeId);

    // Retrieve all active assignments

    const assignments = await Assignment.find({
      isActive: true
    })
      .populate("brand")
      .populate("process");

    const employeeAssignments = assignments.filter(
      item =>
        item.employee.toString() ===
        employee._id.toString()
    );

    console.log("Employee assignments:");

    for (const item of employeeAssignments) {

      console.log(
        item.brand.brandName +
        " - " +
        item.process.processName
      );

    }

    // Calculate brand distribution

    const brands = await Brand.find({
      isActive: true
    });

    let singleEmployeeBrands = 0;
    let multiEmployeeBrands = 0;
    let otherBrands = 0;

    for (const item of brands) {

      const employeeIds = new Set(
        assignments
          .filter(
            assignment =>
              assignment.brand?._id.toString() ===
              item._id.toString()
          )
          .map(
            assignment =>
              assignment.employee.toString()
          )
      );

      if (employeeIds.size === 1) {

        singleEmployeeBrands++;

      } else if (
        employeeIds.size >= 2 &&
        employeeIds.size <= 3
      ) {

        multiEmployeeBrands++;

      } else {

        otherBrands++;

      }

    }

    const employeeBrands = new Set(
      employeeAssignments.map(
        item => item.brand.brandName
      )
    );

    console.log("------------------------------");

    console.log(
      "Total employees:",
      await Employee.countDocuments({
        isActive: true
      })
    );

    console.log("Total brands:", brands.length);

    console.log(
      "Total active assignments:",
      assignments.length
    );

    console.log(
      "Single-employee brands:",
      singleEmployeeBrands
    );

    console.log(
      "Multi-employee brands:",
      multiEmployeeBrands
    );

    console.log("Other brands:", otherBrands);

    console.log(
      "Single-employee brand percentage:",
      (
        singleEmployeeBrands /
        brands.length * 100
      ).toFixed(2) + "%"
    );

    console.log(
      "Employee works across brands:",
      [...employeeBrands].join(", ")
    );

    console.log(
      "Cross-brand configuration completed successfully"
    );

  } catch (error) {

    console.error("Error:", error.message);

    process.exitCode = 1;

  } finally {

    await mongoose.disconnect();

  }

}

updateCrossBrandAssignments();