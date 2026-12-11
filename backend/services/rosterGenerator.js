const Employee = require("../models/Employee");
const Assignment = require("../models/Assignment");
const WorkingRule = require("../models/WorkingRule");
const Leave = require("../models/Leave");
const Holiday = require("../models/Holiday");
const Roster = require("../models/Roster");

const { validateRoster } = require("./conflictValidator");
const { distributeWeeklyOffs } = require("./weeklyOffService");

const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

const dateKey = date =>
  new Date(date).toISOString().slice(0, 10);

// Convert time into minutes
function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// Create shift interval
function getShift(date, rule) {

  const start = timeToMinutes(
    rule.shiftStart || "09:00"
  );

  let end = timeToMinutes(
    rule.shiftEnd || "18:00"
  );

  // Handle overnight shifts
  if (end < start) {
    end += 1440;
  }

  const base = new Date(date);
  base.setUTCHours(0, 0, 0, 0);

  return {
    start: base.getTime() + start * 60000,
    end: base.getTime() + end * 60000,
    allowParallelWork: rule.allowParallelWork !== false
  };
}

// Check shift compatibility
function isCompatible(newShift, existingShifts) {

  return existingShifts.every(existing => {

    const overlap =
      newShift.start < existing.end &&
      existing.start < newShift.end;

    if (!overlap) {
      return true;
    }

    return (
      newShift.allowParallelWork &&
      existing.allowParallelWork
    );
  });
}

// Calculate employee preference penalty
function getPreferencePenalty(
  employee,
  assignment,
  rule,
  dayName
) {

  const preferences = employee?.preferences;

  if (!preferences) {
    return 0;
  }

  let penalty = 0;

  // Preferred day off
  if (
    preferences.preferredDaysOff?.includes(dayName)
  ) {
    penalty += 50;
  }

  // Preferred working days
  else if (
    preferences.preferredWorkingDays?.length > 0 &&
    !preferences.preferredWorkingDays.includes(dayName)
  ) {
    penalty += 15;
  }

  // Preferred shift
  const shiftStart = rule.shiftStart || "09:00";
  const shiftEnd = rule.shiftEnd || "18:00";

  const startMismatch =
    preferences.preferredShiftStart &&
    preferences.preferredShiftStart !== shiftStart;

  const endMismatch =
    preferences.preferredShiftEnd &&
    preferences.preferredShiftEnd !== shiftEnd;

  if (startMismatch || endMismatch) {
    penalty += 20;
  }

  // Preferred brands
  const preferredBrands = (
    preferences.preferredBrands || []
  ).map(item => item.toString());

  if (
    preferredBrands.length > 0 &&
    !preferredBrands.includes(
      assignment.brand._id.toString()
    )
  ) {
    penalty += 10;
  }

  // Preferred processes
  const preferredProcesses = (
    preferences.preferredProcesses || []
  ).map(item => item.toString());

  if (
    preferredProcesses.length > 0 &&
    !preferredProcesses.includes(
      assignment.process._id.toString()
    )
  ) {
    penalty += 10;
  }

  return penalty;
}

// Generate monthly roster
async function generateRoster(month, year) {

  month = Number(month);
  year = Number(year);

  // Validate month and year
  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100
  ) {
    throw new Error("Invalid month or year");
  }

  const startDate = new Date(
    Date.UTC(year, month - 1, 1)
  );

  const nextMonth = new Date(
    Date.UTC(year, month, 1)
  );

  const totalDays = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  // 1. Retrieve database records

  const employees = await Employee.find({
    isActive: true
  }).sort({ employeeId: 1 });

  const assignments = await Assignment.find({
    isActive: true
  })
    .populate("brand")
    .populate("process");

  const rules = await WorkingRule.find({
    isActive: true
  })
    .populate("brand")
    .populate("process");

  const leaves = await Leave.find({
    status: "Approved",
    startDate: { $lt: nextMonth },
    endDate: { $gte: startDate }
  });

  const holidays = await Holiday.find({
    isActive: true,
    date: {
      $gte: startDate,
      $lt: nextMonth
    }
  });

  if (employees.length === 0) {
    throw new Error("No active employees found");
  }

  // Create employee map

  const employeeMap = new Map(
    employees.map(employee => [
      employee._id.toString(),
      employee
    ])
  );

  // Filter active assignments and rules

  const activeAssignments = assignments.filter(
    item =>
      item.brand?.isActive &&
      item.process?.isActive &&
      employeeMap.has(item.employee.toString())
  );

  const activeRules = rules.filter(
    item =>
      item.brand?.isActive &&
      item.process?.isActive
  );

  const assignmentMap = new Map(
    activeAssignments.map(item => [
      item._id.toString(),
      item
    ])
  );

  const ruleMap = new Map(
    activeRules.map(rule => [
      rule.brand._id.toString() + "_" +
      rule.process._id.toString(),
      rule
    ])
  );

  function findRule(assignment) {

    const key =
      assignment.brand._id.toString() + "_" +
      assignment.process._id.toString();

    return ruleMap.get(key);
  }

  // 2. Protect manual and published records

  const existingRecords = await Roster.find({
    date: {
      $gte: startDate,
      $lt: nextMonth
    }
  });

  const protectedRecords = new Map();
  const employeeShifts = new Map();

  for (const employee of employees) {

    employeeShifts.set(
      employee._id.toString(),
      []
    );
  }

  function reserveExistingShifts(record) {

    if (record.status !== "Working") {
      return;
    }

    const employeeId = record.employee.toString();

    if (!employeeShifts.has(employeeId)) {
      return;
    }

    for (const assignmentId of record.assignments) {

      const assignment = assignmentMap.get(
        assignmentId.toString()
      );

      if (
        !assignment ||
        assignment.employee.toString() !== employeeId
      ) {
        continue;
      }

      const rule = findRule(assignment);

      if (rule) {

        employeeShifts.get(employeeId).push(
          getShift(record.date, rule)
        );
      }
    }
  }

  for (const record of existingRecords) {

    if (
      record.isManuallyEdited ||
      record.publicationStatus === "Published"
    ) {

      const key =
        record.employee.toString() + "_" +
        dateKey(record.date);

      protectedRecords.set(key, record);

      reserveExistingShifts(record);
    }
  }

  // 3. Retrieve adjacent month records
  // Six days on either side cover partial weeks

  const previousWeekStart = new Date(startDate);

  previousWeekStart.setUTCDate(
    previousWeekStart.getUTCDate() - 6
  );

  const followingWeekEnd = new Date(nextMonth);

  followingWeekEnd.setUTCDate(
    followingWeekEnd.getUTCDate() + 6
  );

  const adjacentRecords = await Roster.find({
    $or: [
      {
        date: {
          $gte: previousWeekStart,
          $lt: startDate
        }
      },
      {
        date: {
          $gte: nextMonth,
          $lt: followingWeekEnd
        }
      }
    ]
  });

  // Reserve adjacent shifts
  // Prevent overnight shift conflicts

  for (const record of adjacentRecords) {

    reserveExistingShifts(record);
  }

  // 4. Calculate fair weekly off distribution

  const weeklyOffResult = distributeWeeklyOffs({

    employees,

    assignments: activeAssignments,

    rules: activeRules,

    leaves,

    holidays,

    preservedRosters: Array.from(
      protectedRecords.values()
    ),

    // Support cross-month weekly offs
    adjacentRosters: adjacentRecords,

    month,

    year
  });

  const weeklyOffMap = new Map(

    Object.entries(
      weeklyOffResult.weeklyOffs
    ).map(([employeeId, dates]) => [
      employeeId,
      new Set(dates)
    ])
  );

  function hasScheduledWeeklyOff(
    employeeId,
    dateString
  ) {

    return (
      weeklyOffMap.get(employeeId)?.has(dateString) ||
      false
    );
  }

  const rosterData = [];
  const generationWarnings = [];

  const skippedIncompatible = new Set();

  let skippedNonPreferredAssignments = 0;
  let preferenceOverrideAssignments = 0;

  // 5. Generate roster for each day

  for (let day = 1; day <= totalDays; day++) {

    const date = new Date(
      Date.UTC(year, month - 1, day)
    );

    const dateString = dateKey(date);

    const dayName = days[date.getUTCDay()];

    const holiday = holidays.find(
      item => dateKey(item.date) === dateString
    );

    const dailyRecords = new Map();

    // Create employee daily records

    for (const employee of employees) {

      const employeeId = employee._id.toString();

      const recordKey =
        employeeId + "_" + dateString;

      // Preserve manual and published records

      if (protectedRecords.has(recordKey)) {

        dailyRecords.set(employeeId, {
          record: protectedRecords.get(recordKey),
          protected: true
        });

        continue;
      }

      let status = "Working";
      let remarks = "";

      const approvedLeave = leaves.find(
        leave =>
          leave.employee.toString() === employeeId &&
          dateString >= dateKey(leave.startDate) &&
          dateString <= dateKey(leave.endDate)
      );

      // Priority 1: Approved leave

      if (approvedLeave) {

        status = approvedLeave.leaveType;

        remarks = approvedLeave.reason || status;
      }

      // Priority 2: Fixed or flexible weekly off

      else if (
        hasScheduledWeeklyOff(employeeId, dateString)
      ) {

        status = "Weekly Off";

        remarks =
          employee.weeklyOffMode === "Flexible" &&
          !employee.weeklyOff?.length
            ? "Fair flexible weekly off allocated"
            : "Scheduled mandatory weekly off";
      }

      const record = {

        employee: employee._id,

        date,

        status,

        assignments: [],

        remarks,

        isManuallyEdited: false,

        publicationStatus: "Draft"
      };

      dailyRecords.set(employeeId, {
        record,
        protected: false
      });
    }

    // 6. Identify operating brand-process rules

    const operatingRules = activeRules.filter(
      rule =>
        rule.workingDays.includes(dayName) &&
        (!holiday || rule.worksOnPublicHolidays)
    );

    const tasks = operatingRules.map(rule => {

      const requiredStaff =
        rule.dailyMinimumStaff?.get(dayName) ??
        rule.minimumStaff;

      const candidates = activeAssignments.filter(
        assignment =>
          assignment.brand._id.toString() ===
            rule.brand._id.toString() &&
          assignment.process._id.toString() ===
            rule.process._id.toString()
      );

      return {
        rule,
        requiredStaff,
        candidates
      };
    });

    // Calculate candidate preference penalty

    function candidatePenalty(assignment, rule) {

      const employee = employeeMap.get(
        assignment.employee.toString()
      );

      return getPreferencePenalty(
        employee,
        assignment,
        rule,
        dayName
      );
    }

    // Find available and compatible candidates

    function getAvailableCandidates(task) {

      return task.candidates.filter(assignment => {

        const employeeId =
          assignment.employee.toString();

        const entry = dailyRecords.get(employeeId);

        if (
          !entry ||
          entry.protected ||
          entry.record.status !== "Working" ||
          hasScheduledWeeklyOff(employeeId, dateString)
        ) {
          return false;
        }

        return isCompatible(
          getShift(date, task.rule),
          employeeShifts.get(employeeId) || []
        );
      });
    }

    // Count existing staffing coverage

    function getAssignedEmployees(task) {

      const assignedEmployees = new Set();

      for (const assignment of task.candidates) {

        const employeeId =
          assignment.employee.toString();

        const entry = dailyRecords.get(employeeId);

        if (
          !entry ||
          entry.record.status !== "Working"
        ) {
          continue;
        }

        const onLeave = leaves.some(
          leave =>
            leave.employee.toString() === employeeId &&
            dateString >= dateKey(leave.startDate) &&
            dateString <= dateKey(leave.endDate)
        );

        if (
          onLeave ||
          hasScheduledWeeklyOff(employeeId, dateString)
        ) {
          continue;
        }

        const alreadyAssigned =
          entry.record.assignments.some(
            id =>
              id.toString() ===
              assignment._id.toString()
          );

        if (alreadyAssigned) {

          assignedEmployees.add(employeeId);
        }
      }

      return assignedEmployees;
    }

    // Prioritize tasks with fewer available employees

    tasks.sort((a, b) => {

      const shortageA =
        getAvailableCandidates(a).length +
        getAssignedEmployees(a).size -
        a.requiredStaff;

      const shortageB =
        getAvailableCandidates(b).length +
        getAssignedEmployees(b).size -
        b.requiredStaff;

      return (
        shortageA - shortageB ||
        b.requiredStaff - a.requiredStaff
      );
    });

    // Assign a compatible task

    function assignTask(assignment, rule) {

      const employeeId =
        assignment.employee.toString();

      const entry = dailyRecords.get(employeeId);

      if (
        !entry ||
        entry.protected ||
        entry.record.status !== "Working" ||
        hasScheduledWeeklyOff(employeeId, dateString)
      ) {
        return false;
      }

      const alreadyAssigned =
        entry.record.assignments.some(
          id =>
            id.toString() ===
            assignment._id.toString()
        );

      if (alreadyAssigned) {
        return false;
      }

      const newShift = getShift(date, rule);

      const shifts =
        employeeShifts.get(employeeId) || [];

      if (!isCompatible(newShift, shifts)) {

        skippedIncompatible.add(
          dateString + "_" + assignment._id.toString()
        );

        return false;
      }

      entry.record.assignments.push(
        assignment._id
      );

      shifts.push(newShift);

      employeeShifts.set(employeeId, shifts);

      return true;
    }

    // 7. Meet minimum staffing requirements

    for (const task of tasks) {

      const assignedEmployees =
        getAssignedEmployees(task);

      const candidates = [...task.candidates];

      // Prefer better preference matches
      // Use workload as a tie-breaker

      candidates.sort((a, b) => {

        const penaltyA =
          candidatePenalty(a, task.rule);

        const penaltyB =
          candidatePenalty(b, task.rule);

        const first = dailyRecords.get(
          a.employee.toString()
        );

        const second = dailyRecords.get(
          b.employee.toString()
        );

        const workloadA =
          first?.record.assignments.length || 0;

        const workloadB =
          second?.record.assignments.length || 0;

        return (
          penaltyA - penaltyB ||
          workloadA - workloadB ||
          a.employee.toString().localeCompare(
            b.employee.toString()
          )
        );
      });

      for (const assignment of candidates) {

        if (
          assignedEmployees.size >= task.requiredStaff
        ) {
          break;
        }

        const employeeId =
          assignment.employee.toString();

        if (assignedEmployees.has(employeeId)) {
          continue;
        }

        if (assignTask(assignment, task.rule)) {

          assignedEmployees.add(employeeId);

          // Allow preference overrides for coverage

          if (
            candidatePenalty(assignment, task.rule) > 0
          ) {

            preferenceOverrideAssignments++;

            const record =
              dailyRecords.get(employeeId).record;

            record.remarks =
              "Preference overridden for minimum staffing";
          }
        }
      }
    }

    // 8. Add optional compatible assignments

    for (const task of tasks) {

      for (const assignment of task.candidates) {

        const employeeId =
          assignment.employee.toString();

        const entry = dailyRecords.get(employeeId);

        if (
          !entry ||
          entry.protected ||
          entry.record.status !== "Working"
        ) {
          continue;
        }

        const alreadyAssigned =
          entry.record.assignments.some(
            id =>
              id.toString() ===
              assignment._id.toString()
          );

        if (alreadyAssigned) {
          continue;
        }

        const penalty =
          candidatePenalty(assignment, task.rule);

        if (penalty > 0) {

          skippedNonPreferredAssignments++;

          continue;
        }

        assignTask(assignment, task.rule);
      }
    }

    // 9. Finalize daily roster records

    for (const [employeeId, entry] of dailyRecords) {

      if (entry.protected) {
        continue;
      }

      const record = entry.record;

      const employee = employeeMap.get(employeeId);

      const employeeAssignments =
        activeAssignments.filter(
          assignment =>
            assignment.employee.toString() ===
            employeeId
        );

      // Report missing working rules

      for (const assignment of employeeAssignments) {

        if (!findRule(assignment)) {

          generationWarnings.push({

            type: "MISSING_WORKING_RULE",

            severity: "High",

            date: dateString,

            employee: employee.name,

            brand: assignment.brand.brandName,

            process: assignment.process.processName,

            message: "Working rule is not configured"
          });
        }
      }

      if (
        record.status === "Working" &&
        record.assignments.length === 0
      ) {

        if (employeeAssignments.length === 0) {

          record.remarks =
            "No employee assignments configured";

        } else if (holiday) {

          record.status = "Public Holiday";

          record.remarks = holiday.holidayName;

        } else if (
          employee.preferences?.preferredDaysOff
            ?.includes(dayName)
        ) {

          record.status = "Weekly Off";

          record.remarks =
            "Preferred day off respected";

        } else {

          record.status = "Weekly Off";

          record.remarks =
            "No compatible or required work scheduled";
        }
      }

      rosterData.push(record);
    }
  }

  // 10. Save generated records

  if (rosterData.length > 0) {

    const operations = rosterData.map(record => ({

      updateOne: {

        filter: {

          employee: record.employee,

          date: record.date,

          isManuallyEdited: { $ne: true },

          publicationStatus: { $ne: "Published" }
        },

        update: {
          $set: record
        },

        upsert: true
      }
    }));

    await Roster.bulkWrite(operations);
  }

  // 11. Validate saved monthly roster

  const validation = await validateRoster(
    month,
    year
  );

  // Calculate planned weekly off allocation summary

  const totalAllocatedWeeklyOffs =
    Object.values(
      weeklyOffResult.weeklyOffs
    ).reduce(
      (total, dates) => total + dates.length,
      0
    );

  const flexibleWeeklyOffAllocations =
    rosterData.filter(
      record =>
        record.status === "Weekly Off" &&
        record.remarks ===
          "Fair flexible weekly off allocated"
    ).length;

  // 12. Return complete generation summary

  return {

    message: "Monthly roster generated successfully",

    month,

    year,

    totalEmployees: employees.length,

    totalDays,

    generatedRecords: rosterData.length,

    preservedRecords: protectedRecords.size,

    totalRosterRecords:
      validation.totalRosterRecords,

    skippedIncompatibleAssignments:
      skippedIncompatible.size,

    skippedNonPreferredAssignments,

    preferenceOverrideAssignments,

    totalConflicts:
      validation.totalConflicts,

    highSeverityConflicts:
      validation.highSeverityConflicts,

    mediumSeverityConflicts:
      validation.mediumSeverityConflicts,

    shiftOverlapConflicts:
      validation.shiftOverlapConflicts,

    totalPreferenceWarnings:
      validation.totalPreferenceWarnings,

    isValid: validation.isValid,

    conflictSummary:
      validation.conflictSummary,

    preferenceSummary:
      validation.preferenceSummary,

    // Weekly off fairness summary

    weeklyOffFairness: {

      enabled: true,

      totalEmployees:
        weeklyOffResult.totalEmployees,

      fixedEmployees:
        weeklyOffResult.fixedEmployees,

      flexibleEmployees:
        weeklyOffResult.flexibleEmployees,

      totalCalendarWeeks:
        weeklyOffResult.totalCalendarWeeks,

      adjacentRecordsChecked:
        adjacentRecords.length,

      totalAllocatedWeeklyOffs,

      flexibleWeeklyOffAllocations,

      dailyOffDistribution:
        weeklyOffResult.dailyOffDistribution,

      totalWarnings:
        weeklyOffResult.totalWarnings,

      warnings:
        weeklyOffResult.warnings
    },

    generationWarnings,

    conflicts:
      validation.conflicts,

    preferenceWarnings:
      validation.preferenceWarnings
  };
}

module.exports = { generateRoster };