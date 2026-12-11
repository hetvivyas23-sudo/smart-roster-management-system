const Employee = require("../models/Employee");
const Assignment = require("../models/Assignment");
const WorkingRule = require("../models/WorkingRule");
const Leave = require("../models/Leave");
const Holiday = require("../models/Holiday");
const Roster = require("../models/Roster");

const { validateShifts } = require("./shiftValidator");
const { validatePreferences } = require("./preferenceValidator");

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

function isFlexible(employee) {
  return (
    employee.weeklyOffMode === "Flexible" &&
    !employee.weeklyOff?.length
  );
}

function isAllocatedWeeklyOff(record) {
  return (
    record?.status === "Weekly Off" &&
    (
      record.isManuallyEdited === true ||
      [
        "Fair flexible weekly off allocated",
        "Scheduled mandatory weekly off",
        "Scheduled weekly off"
      ].includes(record.remarks)
    )
  );
}

// Generate complete Monday-Sunday calendar weeks
function getCalendarWeeks(startDate, totalDays) {

  const weeks = new Map();

  for (let index = 0; index < totalDays; index++) {

    const date = new Date(startDate);

    date.setUTCDate(
      startDate.getUTCDate() + index
    );

    const monday = new Date(date);

    monday.setUTCDate(
      date.getUTCDate() -
      ((date.getUTCDay() + 6) % 7)
    );

    const key = dateKey(monday);

    if (!weeks.has(key)) {

      const weekDates = Array.from(
        { length: 7 },
        (_, dayIndex) => {

          const weekDate = new Date(monday);

          weekDate.setUTCDate(
            monday.getUTCDate() + dayIndex
          );

          return dateKey(weekDate);
        }
      );

      weeks.set(key, weekDates);
    }
  }

  return Array.from(weeks.values());
}

// Validate monthly roster
async function validateRoster(month, year) {

  month = Number(month);
  year = Number(year);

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
  });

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

  const rosters = await Roster.find({
    date: {
      $gte: startDate,
      $lt: nextMonth
    }
  });

  if (rosters.length === 0) {
    throw new Error(
      "No roster found. Generate the monthly roster first."
    );
  }

  const conflicts = [];
  const fairnessWarnings = [];

  // 2. Validate each day

  for (let day = 1; day <= totalDays; day++) {

    const date = new Date(
      Date.UTC(year, month - 1, day)
    );

    const dateString = dateKey(date);

    const dayName = days[date.getUTCDay()];

    const holiday = holidays.find(
      item => dateKey(item.date) === dateString
    );

    const dailyRoster = rosters.filter(
      item => dateKey(item.date) === dateString
    );

    const validCoverage = new Map();

    // 3. Validate employee schedules

    for (const employee of employees) {

      const employeeId = employee._id.toString();

      const record = dailyRoster.find(
        item =>
          item.employee.toString() === employeeId
      );

      // Missing roster record

      if (!record) {

        conflicts.push({
          type: "MISSING_ROSTER",
          severity: "High",
          date: dateString,
          employee: employee.name,
          employeeId: employee.employeeId,
          message: "Employee roster record is missing"
        });

        continue;
      }

      // Check approved leave

      const approvedLeave = leaves.find(
        leave =>
          leave.employee.toString() === employeeId &&
          dateString >= dateKey(leave.startDate) &&
          dateString <= dateKey(leave.endDate)
      );

      let employeeAvailable = true;

      if (
        approvedLeave &&
        record.status !== approvedLeave.leaveType
      ) {

        conflicts.push({
          type: "LEAVE_CONFLICT",
          severity: "High",
          date: dateString,
          employee: employee.name,
          expectedStatus: approvedLeave.leaveType,
          actualStatus: record.status,
          message: "Roster conflicts with approved leave"
        });

        employeeAvailable = false;
      }

      // Check mandatory fixed weekly offs

      if (
        record.status === "Working" &&
        employee.weeklyOff?.includes(dayName)
      ) {

        conflicts.push({
          type: "WEEKLY_OFF_CONFLICT",
          severity: "High",
          date: dateString,
          employee: employee.name,
          employeeId: employee.employeeId,
          message:
            "Employee scheduled on mandatory weekly off"
        });

        employeeAvailable = false;
      }

      // Non-working employee with assignments

      if (
        record.status !== "Working" &&
        record.assignments.length > 0
      ) {

        conflicts.push({
          type: "STATUS_ASSIGNMENT_CONFLICT",
          severity: "High",
          date: dateString,
          employee: employee.name,
          message:
            "Non-working employee has work assignments"
        });
      }

      if (record.status !== "Working") {
        continue;
      }

      // Working employee without assignments

      if (record.assignments.length === 0) {

        conflicts.push({
          type: "NO_ASSIGNMENT",
          severity: "Medium",
          date: dateString,
          employee: employee.name,
          message: "Working employee has no assignments"
        });
      }

      // 4. Validate brand and process assignments

      for (const assignmentId of record.assignments) {

        const assignment = assignments.find(
          item =>
            item._id.toString() ===
            assignmentId.toString()
        );

        if (
          !assignment ||
          assignment.employee.toString() !== employeeId ||
          !assignment.brand?.isActive ||
          !assignment.process?.isActive
        ) {

          conflicts.push({
            type: "INVALID_ASSIGNMENT",
            severity: "High",
            date: dateString,
            employee: employee.name,
            assignmentId,
            message: "Assignment is invalid or inactive"
          });

          continue;
        }

        const rule = rules.find(
          item =>
            item.brand?._id.toString() ===
              assignment.brand._id.toString() &&
            item.process?._id.toString() ===
              assignment.process._id.toString()
        );

        // Missing working rule

        if (!rule) {

          conflicts.push({
            type: "MISSING_WORKING_RULE",
            severity: "High",
            date: dateString,
            employee: employee.name,
            brand: assignment.brand.brandName,
            process: assignment.process.processName,
            message: "Working rule is not configured"
          });

          continue;
        }

        // Check permitted working days

        if (!rule.workingDays.includes(dayName)) {

          conflicts.push({
            type: "WORKING_DAY_CONFLICT",
            severity: "High",
            date: dateString,
            employee: employee.name,
            brand: assignment.brand.brandName,
            process: assignment.process.processName,
            message: "Process does not operate on this day"
          });

          continue;
        }

        // Check public holiday rules

        if (holiday && !rule.worksOnPublicHolidays) {

          conflicts.push({
            type: "PUBLIC_HOLIDAY_CONFLICT",
            severity: "High",
            date: dateString,
            employee: employee.name,
            brand: assignment.brand.brandName,
            process: assignment.process.processName,
            holiday: holiday.holidayName,
            message:
              "Process is closed on this public holiday"
          });

          continue;
        }

        // Count valid employee coverage

        if (employeeAvailable) {

          const key =
            assignment.brand._id.toString() + "_" +
            assignment.process._id.toString();

          if (!validCoverage.has(key)) {

            validCoverage.set(key, new Set());
          }

          validCoverage.get(key).add(employeeId);
        }
      }
    }

    // 5. Validate minimum staffing requirements

    for (const rule of rules) {

      if (
        !rule.brand?.isActive ||
        !rule.process?.isActive
      ) {
        continue;
      }

      if (!rule.workingDays.includes(dayName)) {
        continue;
      }

      if (holiday && !rule.worksOnPublicHolidays) {
        continue;
      }

      const requiredStaff =
        rule.dailyMinimumStaff?.get(dayName) ??
        rule.minimumStaff;

      const key =
        rule.brand._id.toString() + "_" +
        rule.process._id.toString();

      const availableStaff =
        validCoverage.get(key)?.size || 0;

      if (availableStaff < requiredStaff) {

        conflicts.push({

          type:
            availableStaff === 0
              ? "NO_COVERAGE"
              : "INSUFFICIENT_STAFF",

          severity: "High",

          date: dateString,

          brand: rule.brand.brandName,

          process: rule.process.processName,

          requiredStaff,

          availableStaff,

          shortage: requiredStaff - availableStaff,

          message:
            availableStaff === 0
              ? "No valid employee coverage"
              : "Minimum staffing requirement not met"
        });
      }
    }
  }

  // 6. Retrieve adjacent month records

  const previousWeekStart = new Date(startDate);

  previousWeekStart.setUTCDate(
    previousWeekStart.getUTCDate() - 6
  );

  const followingWeekEnd = new Date(nextMonth);

  followingWeekEnd.setUTCDate(
    followingWeekEnd.getUTCDate() + 6
  );

  const adjacentRosters = await Roster.find({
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

  const allRosters = [
    ...adjacentRosters,
    ...rosters
  ];

  // 7. Detect shift overlaps

  const activeEmployeeIds = new Set(
    employees.map(
      employee => employee._id.toString()
    )
  );

  const shiftConflicts = validateShifts(

    allRosters.filter(
      record =>
        activeEmployeeIds.has(
          record.employee.toString()
        )
    ),

    assignments,

    rules
  );

  const monthPrefix =
    `${year}-${String(month).padStart(2, "0")}`;

  for (const conflict of shiftConflicts) {

    const belongsToMonth =
      conflict.firstAssignment.date.startsWith(
        monthPrefix
      ) ||
      conflict.secondAssignment.date.startsWith(
        monthPrefix
      );

    if (!belongsToMonth) {
      continue;
    }

    const employee = employees.find(
      item =>
        item._id.toString() === conflict.employee
    );

    conflicts.push({
      ...conflict,
      employeeId:
        employee?.employeeId || conflict.employee,
      employee:
        employee?.name || conflict.employee
    });
  }

  // 8. Validate flexible weekly off fairness

  const flexibleEmployees = employees.filter(
    isFlexible
  );

  const weeks = getCalendarWeeks(
    startDate,
    totalDays
  );

  const employeeWeeklyOffSummary = [];
  const dailyOffDistribution = {};

  let totalFlexibleWeeklyOffs = 0;
  let totalAdjacentWeeklyOffs = 0;

  let totalEmployeeWeeksChecked = 0;
  let totalEmployeeWeeksWithOff = 0;
  let totalEmployeeWeeksWithoutOff = 0;
  let totalIncompleteEmployeeWeeks = 0;

  const completeWeekKeys = new Set();
  const incompleteWeekKeys = new Set();

  for (const employee of flexibleEmployees) {

    const employeeId = employee._id.toString();

    const employeeRosters = allRosters.filter(
      record =>
        record.employee.toString() === employeeId
    );

    const employeeRosterMap = new Map(
      employeeRosters.map(record => [
        dateKey(record.date),
        record
      ])
    );

    // Count actual saved weekly offs in selected month

    const allocatedOffs = employeeRosters.filter(
      record =>
        dateKey(record.date).startsWith(monthPrefix) &&
        isAllocatedWeeklyOff(record)
    );

    totalFlexibleWeeklyOffs += allocatedOffs.length;

    for (const record of allocatedOffs) {

      const key = dateKey(record.date);

      dailyOffDistribution[key] =
        (dailyOffDistribution[key] || 0) + 1;
    }

    let weeksWithOff = 0;
    let weeksWithoutOff = 0;
    let incompleteWeeks = 0;

    const weeklyDetails = [];
    const adjacentOffDates = new Set();

    // Check every Monday-Sunday week

    for (const weekDates of weeks) {

      totalEmployeeWeeksChecked++;

      const weeklyRecords = weekDates
        .map(date => employeeRosterMap.get(date))
        .filter(Boolean);

      const weeklyOffRecords = weeklyRecords.filter(
        isAllocatedWeeklyOff
      );

      const missingDates = weekDates.filter(
        date => !employeeRosterMap.has(date)
      );

      const isCompleteWeek =
        missingDates.length === 0;

      const weeklyOffDates = weeklyOffRecords.map(
        record => dateKey(record.date)
      );

      const adjacentOffs = weeklyOffDates.filter(
        date => !date.startsWith(monthPrefix)
      );

      for (const date of adjacentOffs) {

        adjacentOffDates.add(date);
      }

      const crossesMonthBoundary = weekDates.some(
        date => !date.startsWith(monthPrefix)
      );

      const warningDate = weekDates.find(
        date => date.startsWith(monthPrefix)
      );

      let weekStatus = "Satisfied";

      // Track incomplete weeks

      if (!isCompleteWeek) {

        incompleteWeeks++;

        totalIncompleteEmployeeWeeks++;

        incompleteWeekKeys.add(weekDates[0]);

      } else {

        completeWeekKeys.add(weekDates[0]);
      }

      // Check whether weekly off exists

      if (weeklyOffRecords.length > 0) {

        weeksWithOff++;

        totalEmployeeWeeksWithOff++;

      } else if (isCompleteWeek) {

        weeksWithoutOff++;

        totalEmployeeWeeksWithoutOff++;

        weekStatus = "Missing Weekly Off";

        fairnessWarnings.push({

          type: "FLEXIBLE_WEEKLY_OFF_MISSING",

          severity: "Medium",

          date: warningDate,

          weekStart: weekDates[0],

          weekEnd: weekDates[6],

          employee: employee.name,

          employeeId: employee.employeeId,

          message:
            "No allocated flexible weekly off found for this week"
        });

      } else {

        weekStatus = "Pending Adjacent Roster";

        fairnessWarnings.push({

          type: "WEEKLY_OFF_VERIFICATION_PENDING",

          severity: "Low",

          date: warningDate,

          weekStart: weekDates[0],

          weekEnd: weekDates[6],

          employee: employee.name,

          employeeId: employee.employeeId,

          missingDates,

          message:
            "Weekly off cannot be fully verified because some roster dates are missing"
        });
      }

      // Detect multiple weekly offs across months

      if (weeklyOffRecords.length > 1) {

        weekStatus = "Multiple Weekly Offs";

        fairnessWarnings.push({

          type: "MULTIPLE_FLEXIBLE_WEEKLY_OFFS",

          severity: "Low",

          date: warningDate,

          weekStart: weekDates[0],

          weekEnd: weekDates[6],

          employee: employee.name,

          employeeId: employee.employeeId,

          allocatedOffs: weeklyOffRecords.length,

          allocatedDates: weeklyOffDates,

          crossesMonthBoundary,

          message:
            "Multiple allocated weekly offs found in this calendar week"
        });
      }

      weeklyDetails.push({

        weekStart: weekDates[0],

        weekEnd: weekDates[6],

        crossesMonthBoundary,

        isCompleteWeek,

        allocatedOffs: weeklyOffRecords.length,

        allocatedDates: weeklyOffDates,

        adjacentOffDates: adjacentOffs,

        missingDates,

        status: weekStatus
      });
    }

    totalAdjacentWeeklyOffs += adjacentOffDates.size;

    employeeWeeklyOffSummary.push({

      employee: employee.name,

      employeeId: employee.employeeId,

      weeklyOffMode: "Flexible",

      totalAllocatedOffs: allocatedOffs.length,

      allocatedDates: allocatedOffs.map(
        record => dateKey(record.date)
      ).sort(),

      adjacentOffDates:
        Array.from(adjacentOffDates).sort(),

      weeksWithOff,

      weeksWithoutOff,

      incompleteWeeks,

      weeklyDetails
    });
  }

  // 9. Validate employee preferences

  const preferenceWarnings = validatePreferences(
    rosters,
    employees,
    assignments,
    rules
  );

  preferenceWarnings.push(...fairnessWarnings);

  const preferenceSummary = {};

  for (const warning of preferenceWarnings) {

    preferenceSummary[warning.type] =
      (preferenceSummary[warning.type] || 0) + 1;
  }

  // 10. Group mandatory and operational conflicts

  const conflictSummary = {};

  for (const conflict of conflicts) {

    conflictSummary[conflict.type] =
      (conflictSummary[conflict.type] || 0) + 1;
  }

  const highSeverityConflicts = conflicts.filter(
    item => item.severity === "High"
  ).length;

  const mediumSeverityConflicts = conflicts.filter(
    item => item.severity === "Medium"
  ).length;

  // 11. Calculate fairness percentage

  const resolvedEmployeeWeeks =
    totalEmployeeWeeksWithOff +
    totalEmployeeWeeksWithoutOff;

  const weeklyOffSatisfactionPercentage =
    resolvedEmployeeWeeks > 0
      ? Number(
          (
            totalEmployeeWeeksWithOff /
            resolvedEmployeeWeeks * 100
          ).toFixed(2)
        )
      : null;

  // 12. Return complete validation result

  return {

    message: "Roster validation completed successfully",

    month,

    year,

    totalRosterRecords: rosters.length,

    isValid: conflicts.length === 0,

    totalConflicts: conflicts.length,

    highSeverityConflicts,

    mediumSeverityConflicts,

    shiftOverlapConflicts:
      conflictSummary.SHIFT_OVERLAP || 0,

    totalPreferenceWarnings:
      preferenceWarnings.length,

    conflictSummary,

    preferenceSummary,

    weeklyOffFairness: {

      enabled: true,

      totalEmployees: employees.length,

      fixedEmployees:
        employees.length - flexibleEmployees.length,

      flexibleEmployees:
        flexibleEmployees.length,

      totalCalendarWeeks: weeks.length,

      totalWeeksChecked: weeks.length,

      partialWeeksSkipped: 0,

      completeCalendarWeeks:
        weeks.filter(
          week =>
            completeWeekKeys.has(week[0]) &&
            !incompleteWeekKeys.has(week[0])
        ).length,

      incompleteCalendarWeeks:
        incompleteWeekKeys.size,

      adjacentRecordsChecked:
        adjacentRosters.length,

      totalFlexibleWeeklyOffs,

      totalAdjacentWeeklyOffs,

      totalEmployeeWeeksChecked,

      totalEmployeeWeeksWithOff,

      totalEmployeeWeeksWithoutOff,

      totalIncompleteEmployeeWeeks,

      weeklyOffSatisfactionPercentage,

      averageFlexibleWeeklyOffs:
        flexibleEmployees.length > 0
          ? Number(
              (
                totalFlexibleWeeklyOffs /
                flexibleEmployees.length
              ).toFixed(2)
            )
          : 0,

      totalFairnessWarnings:
        fairnessWarnings.length,

      dailyOffDistribution,

      employeeWeeklyOffSummary,

      warnings: fairnessWarnings
    },

    conflicts,

    preferenceWarnings
  };
}

module.exports = { validateRoster };