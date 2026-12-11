const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "../.env")
});

// Import database models
const Employee = require("../models/Employee");
const Pod = require("../models/Pod");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const Assignment = require("../models/Assignment");
const WorkingRule = require("../models/WorkingRule");
const Leave = require("../models/Leave");
const Holiday = require("../models/Holiday");

// Working days
const allDays = [
  "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday", "Sunday"
];

const sixDays = allDays.slice(0, 6);

// Insert or reuse existing records
async function createRecord(Model, filter, data) {
  const existingRecord = await Model.findOne(filter);

  if (existingRecord) {
    return existingRecord;
  }

  return await Model.create(data);
}

async function seedData() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Atlas connected successfully");

    // 1. CREATE PODS

    const podNames = [
      "Pod Alpha",
      "Pod Beta",
      "Pod Gamma",
      "Pod Delta",
      "Pod Omega"
    ];

    const pods = [];

    for (const podName of podNames) {
      const pod = await createRecord(
        Pod,
        { podName },
        { podName, isActive: true }
      );

      pods.push(pod);
    }

    console.log("5 pods ready");

    // 2. CREATE EMPLOYEES

    const employeeNames = [
      "Aarav Sharma",
      "Diya Patel",
      "Vivaan Shah",
      "Ananya Mehta",
      "Arjun Joshi",
      "Ishita Desai",
      "Reyansh Gupta",
      "Myra Verma",
      "Aditya Singh",
      "Kiara Jain",
      "Rohan Kapoor",
      "Avni Trivedi",
      "Krish Malhotra",
      "Riya Bhatt",
      "Dhruv Agarwal",
      "Saanvi Rao",
      "Kabir Saxena",
      "Meera Nair",
      "Atharv Mishra",
      "Aditi Kulkarni",
      "Yash Thakkar",
      "Nisha Pandya",
      "Dev Chawla",
      "Isha Soni",
      "Harsh Modi",
      "Priya Yadav",
      "Om Chauhan",
      "Neha Bansal",
      "Kunal Roy",
      "Tanya Bose",
      "Rahul Das",
      "Sneha Reddy",
      "Parth Vyas",
      "Kavya Dave",
      "Manav Gandhi"
    ];

    const employees = [];

    for (let i = 0; i < employeeNames.length; i++) {
      const employeeId =
        "EMP" + String(i + 1).padStart(3, "0");

      const podIndex = Math.floor(i / 7);
      const isLead = i % 7 === 0;

      const employee = await createRecord(
        Employee,
        { employeeId },
        {
          employeeId,
          name: employeeNames[i],
          email: `employee${i + 1}@example.com`,
          role: isLead ? "Pod Lead" : "Employee",
          pod: pods[podIndex]._id,
          weeklyOff: [
            i % 3 === 0
              ? "Sunday"
              : i % 3 === 1
              ? "Saturday"
              : "Monday"
          ],
          isActive: true
        }
      );

      employees.push(employee);

      if (isLead) {
        await Pod.findByIdAndUpdate(
          pods[podIndex]._id,
          { podLead: employee._id }
        );
      }
    }

    console.log("35 employees and 5 pod leads ready");

    // 3. CREATE PROCESSES

    const processData = [
      {
        processName: "Customer Support",
        shortCode: "CS",
        description: "Handling customer queries"
      },
      {
        processName: "Order Management",
        shortCode: "OM",
        description: "Managing customer orders"
      },
      {
        processName: "Returns and Refunds",
        shortCode: "RR",
        description: "Managing returns and refunds"
      },
      {
        processName: "Quality Assurance",
        shortCode: "QA",
        description: "Monitoring service quality"
      }
    ];

    const processes = [];

    for (const data of processData) {
      const process = await createRecord(
        Process,
        { processName: data.processName },
        { ...data, isActive: true }
      );

      processes.push(process);
    }

    console.log("4 processes ready");

    // 4. CREATE BRANDS

    const brandNames = [
      "GlowCare",
      "UrbanStyle",
      "FreshBasket",
      "TechNova",
      "PureSkin",
      "HomeNest",
      "FitFuel",
      "StyleHub",
      "EcoLife",
      "DailyNeeds",
      "BrightSmile",
      "QuickCart",
      "NatureGlow",
      "SmartLiving",
      "FashionEdge",
      "HappyHome",
      "WellnessPlus",
      "Trendify",
      "GreenEarth",
      "BeautyBloom",
      "MegaMart",
      "ShopSphere",
      "PrimeTech",
      "GlobalStore",
      "EliteFashion"
    ];

    const brands = [];

    for (const brandName of brandNames) {
      const brand = await createRecord(
        Brand,
        { brandName },
        {
          brandName,
          description: `Sample brand - ${brandName}`,
          isActive: true
        }
      );

      brands.push(brand);
    }

    console.log("25 brands ready");

    // 5. CREATE EMPLOYEE ASSIGNMENTS

    for (let b = 0; b < brands.length; b++) {
      for (let p = 0; p < processes.length; p++) {

        let assignedEmployees = [];

        if (b < 20) {
          // 80% brands: one employee handles all processes
          assignedEmployees = [employees[b]];

        } else {
          // 20% brands: multiple employees
          const start = 20 + (b - 20) * 3;

          if (p === 0) {
            assignedEmployees = [
              employees[start],
              employees[start + 1]
            ];
          } else if (p === 1) {
            assignedEmployees = [
              employees[start + 1]
            ];
          } else if (p === 2) {
            assignedEmployees = [
              employees[start + 2]
            ];
          } else {
            assignedEmployees = [
              employees[start],
              employees[start + 2]
            ];
          }
        }

        for (const employee of assignedEmployees) {
          const data = {
            employee: employee._id,
            brand: brands[b]._id,
            process: processes[p]._id
          };

          await createRecord(
            Assignment,
            data,
            { ...data, isActive: true }
          );
        }
      }
    }

    console.log("110 employee assignments ready");

    // 6. CREATE WORKING RULES

    for (let b = 0; b < brands.length; b++) {
      for (let p = 0; p < processes.length; p++) {

        const minimumStaff =
          b >= 20 && p === 0 ? 2 : 1;

        const workingDays =
          (b + p) % 3 === 2 ? sixDays : allDays;

        const worksOnPublicHolidays =
          (b + p) % 3 === 0;

        const filter = {
          brand: brands[b]._id,
          process: processes[p]._id
        };

        await createRecord(
          WorkingRule,
          filter,
          {
            ...filter,
            workingDays,
            worksOnPublicHolidays,
            minimumStaff,
            dailyMinimumStaff: {
              Monday: minimumStaff,
              Friday: minimumStaff,
              Saturday: 1
            },
            isActive: true
          }
        );
      }
    }

    console.log("100 working rules ready");

    // 7. CREATE LEAVES AND COMP OFFS

    const leaveData = [
      {
        employee: employees[0]._id,
        leaveType: "Planned Leave",
        startDate: "2026-12-15",
        endDate: "2026-12-16",
        reason: "Personal work",
        status: "Approved"
      },
      {
        employee: employees[3]._id,
        leaveType: "Planned Leave",
        startDate: "2026-12-18",
        endDate: "2026-12-20",
        reason: "Family function",
        status: "Approved"
      },
      {
        employee: employees[7]._id,
        leaveType: "Comp Off",
        startDate: "2026-12-21",
        endDate: "2026-12-21",
        reason: "Compensatory leave",
        status: "Approved"
      },
      {
        employee: employees[12]._id,
        leaveType: "Unavailable",
        startDate: "2026-12-22",
        endDate: "2026-12-23",
        reason: "Personal commitment",
        status: "Approved"
      },
      {
        employee: employees[20]._id,
        leaveType: "Planned Leave",
        startDate: "2026-12-24",
        endDate: "2026-12-26",
        reason: "Vacation",
        status: "Approved"
      },
      {
        employee: employees[24]._id,
        leaveType: "Comp Off",
        startDate: "2026-12-28",
        endDate: "2026-12-28",
        reason: "Compensatory leave",
        status: "Approved"
      },
      {
        employee: employees[30]._id,
        leaveType: "Planned Leave",
        startDate: "2026-12-29",
        endDate: "2026-12-30",
        reason: "Personal work",
        status: "Pending"
      }
    ];

    for (const data of leaveData) {

      const startDate = new Date(data.startDate);
      const endDate = new Date(data.endDate);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        endDate < startDate
      ) {
        throw new Error("Invalid leave date range");
      }

      await createRecord(
        Leave,
        {
          employee: data.employee,
          leaveType: data.leaveType,
          startDate,
          endDate
        },
        {
          ...data,
          startDate,
          endDate
        }
      );
    }

    console.log("7 leave records ready");

    // 8. CREATE HOLIDAYS

    const holidayData = [
      {
        holidayName: "Christmas",
        date: "2026-12-25",
        description: "Christmas public holiday"
      },
      {
        holidayName: "New Year's Day",
        date: "2027-01-01",
        description: "Sample company holiday"
      },
      {
        holidayName: "Republic Day",
        date: "2027-01-26",
        description: "Republic Day public holiday"
      },
      {
        holidayName: "Independence Day",
        date: "2027-08-15",
        description: "Independence Day public holiday"
      }
    ];

    for (const data of holidayData) {
      await createRecord(
        Holiday,
        { date: new Date(data.date) },
        {
          ...data,
          date: new Date(data.date),
          isActive: true
        }
      );
    }

    console.log("4 holiday records ready");

    // 9. DISPLAY DATABASE SUMMARY

    console.log("\n==============================");
    console.log(" SAMPLE DATA READY");
    console.log("==============================");

    console.log("Pods:", await Pod.countDocuments());
    console.log("Employees:", await Employee.countDocuments());
    console.log("Brands:", await Brand.countDocuments());
    console.log("Processes:", await Process.countDocuments());
    console.log("Assignments:", await Assignment.countDocuments());
    console.log("Working Rules:", await WorkingRule.countDocuments());
    console.log("Leaves:", await Leave.countDocuments());
    console.log("Holidays:", await Holiday.countDocuments());

    console.log("==============================");

  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed");
  }
}

seedData();