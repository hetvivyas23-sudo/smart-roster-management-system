const Assignment = require("../models/Assignment");
const WorkingRule = require("../models/WorkingRule");
const Employee = require("../models/Employee");
const Roster = require("../models/Roster");
const Holiday = require("../models/Holiday");

const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

// Analyze the impact of a roster change

async function analyzeImpact(oldRoster, newRoster) {

  const employeeId =
    (oldRoster.employee._id || oldRoster.employee)
      .toString();

  const employee = await Employee.findById(employeeId);

  if (!employee) {
    throw new Error("Employee not found");
  }

  const date = new Date(oldRoster.date);

  const dateString =
    date.toISOString().slice(0, 10);

  const dayName = days[date.getUTCDay()];

  const startDate = new Date(date);

  startDate.setUTCHours(0, 0, 0, 0);

  const endDate = new Date(startDate);

  endDate.setUTCDate(endDate.getUTCDate() + 1);

  // Retrieve public holiday

  const holiday = await Holiday.findOne({
    isActive: true,
    date: {
      $gte: startDate,
      $lt: endDate
    }
  });

  // Retrieve active assignments

  const assignments = await Assignment.find({
    isActive: true
  })
    .populate("brand")
    .populate("process");

  const rules = await WorkingRule.find({
    isActive: true
  });

  const dailyRosters = await Roster.find({
    date: {
      $gte: startDate,
      $lt: endDate
    }
  });

  const activeEmployees = await Employee.find({
    isActive: true
  }).select("_id");

  const activeEmployeeIds = new Set(
    activeEmployees.map(
      item => item._id.toString()
    )
  );

  // Get assignment IDs before and after editing

  function getAssignmentIds(roster) {

    if (roster.status !== "Working") {
      return new Set();
    }

    return new Set(
      (roster.assignments || []).map(
        item => (item._id || item).toString()
      )
    );
  }

  const oldIds = getAssignmentIds(oldRoster);
  const newIds = getAssignmentIds(newRoster);

  // Identify changed assignments

  const changedIds = new Set([
    ...[...oldIds].filter(id => !newIds.has(id)),
    ...[...newIds].filter(id => !oldIds.has(id))
  ]);

  const affectedAssignments = assignments.filter(
    assignment =>
      changedIds.has(assignment._id.toString()) &&
      assignment.employee.toString() === employeeId &&
      assignment.brand?.isActive &&
      assignment.process?.isActive
  );

  const affectedBrands = new Set();
  const affectedProcesses = new Set();
  const affectedPairs = new Set();

  const impacts = [];

  // Analyze each affected brand and process

  for (const assignment of affectedAssignments) {

    const brandId = assignment.brand._id.toString();

    const processId =
      assignment.process._id.toString();

    const pairKey = brandId + "_" + processId;

    if (affectedPairs.has(pairKey)) {
      continue;
    }

    affectedPairs.add(pairKey);

    const rule = rules.find(
      item =>
        item.brand.toString() === brandId &&
        item.process.toString() === processId
    );

    affectedBrands.add(assignment.brand.brandName);

    affectedProcesses.add(
      assignment.process.processName
    );

    if (!rule) {

      impacts.push({
        brand: assignment.brand.brandName,
        process: assignment.process.processName,
        impactType: "MISSING_WORKING_RULE",
        severity: "High",
        message: "Working rule is not configured"
      });

      continue;
    }

    // Check whether the process operates today

    const isOperating =
      rule.workingDays.includes(dayName) &&
      (!holiday || rule.worksOnPublicHolidays);

    if (!isOperating) {
      continue;
    }

    const requiredStaff =
      rule.dailyMinimumStaff?.get(dayName) ??
      rule.minimumStaff;

    // Get matching assignments

    const matchingAssignments = assignments.filter(
      item =>
        item.brand?._id.toString() === brandId &&
        item.process?._id.toString() === processId
    );

    const assignmentMap = new Map(
      matchingAssignments.map(item => [
        item._id.toString(),
        item.employee.toString()
      ])
    );

    // Calculate scheduled staffing coverage

    function countCoverage(replacementRoster) {

      const coveredEmployees = new Set();

      const records = dailyRosters.filter(
        item => item.employee.toString() !== employeeId
      );

      records.push(replacementRoster);

      for (const record of records) {

        if (record.status !== "Working") {
          continue;
        }

        const recordEmployeeId =
          (record.employee._id || record.employee)
            .toString();

        if (!activeEmployeeIds.has(recordEmployeeId)) {
          continue;
        }

        const hasAssignment =
          [...getAssignmentIds(record)].some(
            id =>
              assignmentMap.get(id) ===
              recordEmployeeId
          );

        if (hasAssignment) {

          coveredEmployees.add(recordEmployeeId);

        }
      }

      return coveredEmployees.size;
    }

    // Compare coverage before and after change

    const beforeCoverage = countCoverage(oldRoster);

    const afterCoverage = countCoverage(newRoster);

    const shortageBefore = Math.max(
      0,
      requiredStaff - beforeCoverage
    );

    const shortageAfter = Math.max(
      0,
      requiredStaff - afterCoverage
    );

    let impactType = "NO_COVERAGE_CHANGE";
    let severity = "Low";

    if (shortageAfter > shortageBefore) {

      impactType =
        afterCoverage === 0
          ? "NO_COVERAGE"
          : "INSUFFICIENT_STAFF";

      severity = "High";

    } else if (afterCoverage < beforeCoverage) {

      impactType = "COVERAGE_REDUCED";
      severity = "Medium";

    } else if (afterCoverage > beforeCoverage) {

      impactType = "COVERAGE_IMPROVED";

    }

    impacts.push({

      brand: assignment.brand.brandName,

      process: assignment.process.processName,

      requiredStaff,

      beforeCoverage,

      afterCoverage,

      shortageBefore,

      shortageAfter,

      coverageChange:
        afterCoverage - beforeCoverage,

      impactType,

      severity

    });
  }

  // Return impact analysis summary

  return {

    message: "Roster impact analysis completed",

    employee: employee.name,

    employeeId: employee.employeeId,

    date: dateString,

    previousStatus: oldRoster.status,

    updatedStatus: newRoster.status,

    isCrossBrandImpact:
      affectedBrands.size > 1,

    totalAffectedBrands:
      affectedBrands.size,

    totalAffectedProcesses:
      affectedProcesses.size,

    totalAffectedBrandProcesses:
      affectedPairs.size,

    affectedBrands: [...affectedBrands],

    affectedProcesses: [...affectedProcesses],

    highSeverityImpacts: impacts.filter(
      item => item.severity === "High"
    ).length,

    impacts

  };
}

module.exports = { analyzeImpact };