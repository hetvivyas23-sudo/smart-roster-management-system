const Employee = require("../models/Employee");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const Assignment = require("../models/Assignment");
const WorkingRule = require("../models/WorkingRule");
const Leave = require("../models/Leave");
const Holiday = require("../models/Holiday");
const Roster = require("../models/Roster");

const { validateShifts } = require("./shiftValidator");

// Check allocated weekly off
function isAllocatedWeeklyOff(record) {

  if (!record || record.status !== "Weekly Off") {
    return false;
  }

  return (
    record.remarks === "Fair flexible weekly off allocated" ||
    record.remarks === "Scheduled mandatory weekly off" ||
    record.remarks === "Scheduled weekly off" ||
    record.isManuallyEdited === true
  );
}

// Calculate employee preference score
function calculatePreferenceScore(
  employee,
  dayName,
  brandId,
  processId,
  rule
) {

  const preferences = employee.preferences || {};

  let score = 100;
  const warnings = [];

  if (
    preferences.preferredDaysOff?.includes(dayName)
  ) {
    score -= 50;
    warnings.push("Employee prefers this day off");
  }

  if (
    preferences.preferredWorkingDays?.length &&
    !preferences.preferredWorkingDays.includes(dayName)
  ) {
    score -= 15;
    warnings.push("Not a preferred working day");
  }

  if (
    (preferences.preferredShiftStart &&
      preferences.preferredShiftStart !== rule.shiftStart) ||
    (preferences.preferredShiftEnd &&
      preferences.preferredShiftEnd !== rule.shiftEnd)
  ) {
    score -= 20;
    warnings.push("Shift preference mismatch");
  }

  if (
    preferences.preferredBrands?.length &&
    !preferences.preferredBrands.some(
      id => id.toString() === brandId.toString()
    )
  ) {
    score -= 10;
    warnings.push("Brand preference mismatch");
  }

  if (
    preferences.preferredProcesses?.length &&
    !preferences.preferredProcesses.some(
      id => id.toString() === processId.toString()
    )
  ) {
    score -= 10;
    warnings.push("Process preference mismatch");
  }

  return {
    score: Math.max(0, score),
    warnings
  };
}

// Suggest eligible replacement employees
async function suggestReplacements(
  date,
  brandName,
  processName
) {

  if (!date || !brandName || !processName) {
    throw new Error(
      "Date, brand and process are required"
    );
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Use YYYY-MM-DD date format");
  }

  const selectedDate = new Date(
    `${date}T00:00:00.000Z`
  );

  if (
    Number.isNaN(selectedDate.getTime()) ||
    selectedDate.toISOString().slice(0, 10) !== date
  ) {
    throw new Error("Invalid date");
  }

  const dayName = selectedDate.toLocaleDateString(
    "en-US",
    {
      weekday: "long",
      timeZone: "UTC"
    }
  );

  const nextDate = new Date(selectedDate);

  nextDate.setUTCDate(
    nextDate.getUTCDate() + 1
  );

  const previousDate = new Date(selectedDate);

  previousDate.setUTCDate(
    previousDate.getUTCDate() - 1
  );

  const rangeEnd = new Date(nextDate);

  rangeEnd.setUTCDate(
    rangeEnd.getUTCDate() + 1
  );

  // 1. Find brand and process

  const brand = await Brand.findOne({
    brandName,
    isActive: true
  });

  const process = await Process.findOne({
    processName,
    isActive: true
  });

  if (!brand || !process) {
    throw new Error("Brand or process not found");
  }

  // 2. Find working rule

  const rule = await WorkingRule.findOne({
    brand: brand._id,
    process: process._id,
    isActive: true
  });

  if (!rule) {
    throw new Error("Working rule not found");
  }

  // Check whether process operates on this date

  const holiday = await Holiday.findOne({
    date: {
      $gte: selectedDate,
      $lt: nextDate
    },
    isActive: true
  });

  if (
    !rule.workingDays.includes(dayName) ||
    (holiday && !rule.worksOnPublicHolidays)
  ) {
    return {
      message: "Process is closed on this date",
      date,
      brand: brandName,
      process: processName,
      requiredStaff: 0,
      currentCoverage: 0,
      shortage: 0,
      totalSuggestions: 0,
      recommendedEmployees: [],
      suggestions: [],
      excludedEmployees: [],
      remainingShortage: 0
    };
  }

  const requiredStaff =
    rule.dailyMinimumStaff?.get(dayName) ??
    rule.minimumStaff;

  // 3. Retrieve active employees

  const employees = await Employee.find({
    isActive: true
  }).populate("pod");

  // Retrieve active assignments and rules

  const allAssignments = await Assignment.find({
    isActive: true
  })
    .populate("brand")
    .populate("process");

  const allRules = await WorkingRule.find({
    isActive: true
  })
    .populate("brand")
    .populate("process");

  // Retrieve approved leaves

  const leaves = await Leave.find({
    status: "Approved",
    startDate: { $lt: nextDate },
    endDate: { $gte: selectedDate }
  });

  // Include adjacent dates for overnight shifts

  const rosters = await Roster.find({
    date: {
      $gte: previousDate,
      $lt: rangeEnd
    }
  }).lean();

  const dailyRosters = rosters.filter(
    item =>
      new Date(item.date).toISOString().slice(0, 10)
      === date
  );

  // 4. Find eligible brand-process assignments

  const targetAssignments = allAssignments.filter(
    item =>
      item.brand?._id.toString() ===
        brand._id.toString() &&
      item.process?._id.toString() ===
        process._id.toString()
  );

  const assignmentIds = new Set(
    targetAssignments.map(
      item => item._id.toString()
    )
  );

  // 5. Count existing coverage

  const coveredEmployees = new Set();

  for (const roster of dailyRosters) {

    if (roster.status !== "Working") {
      continue;
    }

    const employee = employees.find(
      item =>
        item._id.toString() ===
        roster.employee.toString()
    );

    if (!employee) continue;

    // Fixed weekly off protection

    if (employee.weeklyOff?.includes(dayName)) {
      continue;
    }

    const onLeave = leaves.some(
      leave =>
        leave.employee.toString() ===
        employee._id.toString()
    );

    if (onLeave) continue;

    const eligibleAssignments =
      targetAssignments.filter(
        item =>
          item.employee.toString() ===
          employee._id.toString()
      );

    const hasAssignment = roster.assignments.some(
      id =>
        assignmentIds.has(id.toString()) &&
        eligibleAssignments.some(
          item =>
            item._id.toString() === id.toString()
        )
    );

    if (hasAssignment) {
      coveredEmployees.add(
        employee._id.toString()
      );
    }
  }

  const currentCoverage = coveredEmployees.size;

  const shortage = Math.max(
    0,
    requiredStaff - currentCoverage
  );

  if (shortage === 0) {
    return {
      message: "Staffing requirement already satisfied",
      date,
      brand: brandName,
      process: processName,
      requiredStaff,
      currentCoverage,
      shortage,
      totalSuggestions: 0,
      recommendedEmployees: [],
      suggestions: [],
      excludedEmployees: [],
      remainingShortage: 0
    };
  }

  const suggestions = [];
  const excludedEmployees = [];

  // 6. Check each eligible employee

  for (const assignment of targetAssignments) {

    const employee = employees.find(
      item =>
        item._id.toString() ===
        assignment.employee.toString()
    );

    if (!employee) continue;

    const employeeId = employee._id.toString();

    if (coveredEmployees.has(employeeId)) {
      continue;
    }

    const existingRoster = dailyRosters.find(
      item =>
        item.employee.toString() === employeeId
    );

    let exclusionReason = null;

    // Check approved leave or unavailability

    const approvedLeave = leaves.find(
      item =>
        item.employee.toString() === employeeId
    );

    // Priority 1: Approved leave

    if (approvedLeave) {

      exclusionReason = approvedLeave.leaveType;
    }

    // Priority 2: Fixed weekly off

    else if (
      employee.weeklyOff?.includes(dayName)
    ) {

      exclusionReason = "Mandatory weekly off";
    }

    // Priority 3: Allocated flexible weekly off

    else if (
      isAllocatedWeeklyOff(existingRoster)
    ) {

      exclusionReason =
        employee.weeklyOffMode === "Flexible"
          ? "Allocated flexible weekly off"
          : "Allocated weekly off";
    }

    // Priority 4: Published roster protection

    else if (
      existingRoster?.publicationStatus === "Published"
    ) {

      exclusionReason = "Roster is already published";
    }

    // Priority 5: Manager assigned non-working status

    else if (
      existingRoster?.isManuallyEdited &&
      existingRoster.status !== "Working"
    ) {

      exclusionReason =
        "Manager assigned non-working status";
    }

    // Priority 6: Existing leave status

    else if (
      existingRoster &&
      ["Planned Leave", "Comp Off", "Unavailable"]
        .includes(existingRoster.status)
    ) {

      exclusionReason = existingRoster.status;
    }

    // Priority 7: Roster must exist before editing

    else if (!existingRoster) {

      exclusionReason =
        "Employee roster has not been generated";
    }

    // Exclude unavailable employees

    if (exclusionReason) {

      excludedEmployees.push({
        employeeId: employee.employeeId,
        employeeName: employee.name,
        weeklyOffMode:
          employee.weeklyOffMode || "Fixed",
        reason: exclusionReason
      });

      continue;
    }

    // 7. Simulate proposed assignment

    const proposedAssignments = [
      ...new Set([
        ...(existingRoster?.status === "Working"
          ? existingRoster.assignments.map(
              id => id.toString()
            )
          : []),
        assignment._id.toString()
      ])
    ];

    const proposedRoster = {
      ...existingRoster,
      employee: employee._id,
      date: selectedDate,
      status: "Working",
      assignments: proposedAssignments
    };

    const employeeRosters = rosters.filter(
      item =>
        item.employee.toString() === employeeId &&
        new Date(item.date).toISOString().slice(0, 10)
          !== date
    );

    // 8. Validate shift compatibility

    const shiftConflicts = await validateShifts(
      [...employeeRosters, proposedRoster],
      allAssignments,
      allRules
    );

    if (shiftConflicts.length > 0) {

      excludedEmployees.push({
        employeeId: employee.employeeId,
        employeeName: employee.name,
        weeklyOffMode:
          employee.weeklyOffMode || "Fixed",
        reason: "Incompatible or overlapping shifts"
      });

      continue;
    }

    // 9. Calculate preference score

    const preference = calculatePreferenceScore(
      employee,
      dayName,
      brand._id,
      process._id,
      rule
    );

    suggestions.push({

      employeeMongoId: employee._id,

      employeeId: employee.employeeId,

      employeeName: employee.name,

      pod: employee.pod?.podName || "Not assigned",

      weeklyOffMode:
        employee.weeklyOffMode || "Fixed",

      rosterId: existingRoster?._id || null,

      assignmentId: assignment._id,

      currentStatus:
        existingRoster?.status || "Not scheduled",

      proposedStatus: "Working",

      proposedAssignments,

      preferenceScore: preference.score,

      preferenceWarnings: preference.warnings,

      existingWorkload:
        existingRoster?.assignments?.length || 0,

      shiftStart: rule.shiftStart,

      shiftEnd: rule.shiftEnd
    });
  }

  // 10. Rank candidates by preferences and workload

  suggestions.sort(
    (a, b) =>
      b.preferenceScore - a.preferenceScore ||
      a.existingWorkload - b.existingWorkload ||
      a.employeeId.localeCompare(b.employeeId)
  );

  // Count employees excluded due to weekly offs

  const weeklyOffExclusions = excludedEmployees.filter(
    employee =>
      [
        "Mandatory weekly off",
        "Allocated flexible weekly off",
        "Allocated weekly off"
      ].includes(employee.reason)
  ).length;

  // 11. Return complete recommendation result

  return {

    message: suggestions.length
      ? "Eligible replacement employees found"
      : "No eligible replacement employees available",

    date,

    dayName,

    brand: brandName,

    process: processName,

    requiredStaff,

    currentCoverage,

    shortage,

    totalSuggestions: suggestions.length,

    weeklyOffExclusions,

    recommendedEmployees: suggestions.slice(
      0,
      shortage
    ),

    suggestions,

    excludedEmployees,

    remainingShortage: Math.max(
      0,
      shortage - suggestions.length
    ),

    actionRequired: suggestions.length < shortage
      ? "Manager must review staffing or cross-training options"
      : "Manager can review and apply suggested assignments"
  };
}

module.exports = {
  suggestReplacements
};