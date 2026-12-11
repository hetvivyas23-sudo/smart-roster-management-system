const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

const getId = value =>
  String(value?._id || value || "");

const dateKey = date =>
  new Date(date).toISOString().slice(0, 10);

function isAllocatedOff(record) {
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

function distributeWeeklyOffs({
  employees,
  assignments,
  rules,
  leaves = [],
  holidays = [],
  preservedRosters = [],
  adjacentRosters = [],
  month,
  year
}) {

  const weeklyOffs = {};
  const warnings = [];
  const offCounts = {};

  const startDate = new Date(
    Date.UTC(year, month - 1, 1)
  );

  const nextMonth = new Date(
    Date.UTC(year, month, 1)
  );

  const totalDays = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  const dates = Array.from(
    { length: totalDays },
    (_, index) =>
      new Date(Date.UTC(year, month - 1, index + 1))
  );

  const activeEmployees = employees.filter(
    employee => employee.isActive !== false
  );

  const activeAssignments = assignments.filter(
    assignment => assignment.isActive !== false
  );

  const activeRules = rules.filter(
    rule => rule.isActive !== false
  );

  const holidayDates = new Set(
    holidays
      .filter(holiday => holiday.isActive !== false)
      .map(holiday => dateKey(holiday.date))
  );

  const preservedMap = new Map(
    preservedRosters.map(roster => [
      `${getId(roster.employee)}_${dateKey(roster.date)}`,
      roster
    ])
  );

  const adjacentMap = new Map(
    adjacentRosters.map(roster => [
      `${getId(roster.employee)}_${dateKey(roster.date)}`,
      roster
    ])
  );

  function hasApprovedLeave(employeeId, date) {

    return leaves.some(leave =>
      getId(leave.employee) === employeeId &&
      leave.status === "Approved" &&
      dateKey(leave.startDate) <= dateKey(date) &&
      dateKey(leave.endDate) >= dateKey(date)
    );
  }

  function addWeeklyOff(employeeId, key) {

    if (!weeklyOffs[employeeId].includes(key)) {

      weeklyOffs[employeeId].push(key);

      offCounts[key] =
        (offCounts[key] || 0) + 1;
    }
  }

  // 1. Preserve fixed and existing allocated offs

  for (const employee of activeEmployees) {

    const employeeId = getId(employee);

    weeklyOffs[employeeId] = [];

    for (const date of dates) {

      const day = DAYS[date.getUTCDay()];
      const key = dateKey(date);

      const preserved = preservedMap.get(
        `${employeeId}_${key}`
      );

      if (
        isAllocatedOff(preserved) ||
        employee.weeklyOff?.includes(day)
      ) {

        addWeeklyOff(employeeId, key);
      }
    }
  }

  // 2. Calculate potential staffing risk

  function calculateCoverageRisk(employeeId, date) {

    const key = dateKey(date);
    const day = DAYS[date.getUTCDay()];

    let risk = 0;

    const employeeAssignments =
      activeAssignments.filter(
        assignment =>
          getId(assignment.employee) === employeeId
      );

    for (const assignment of employeeAssignments) {

      const rule = activeRules.find(item =>
        getId(item.brand) === getId(assignment.brand) &&
        getId(item.process) === getId(assignment.process)
      );

      if (!rule) continue;

      if (!rule.workingDays?.includes(day)) continue;

      if (
        holidayDates.has(key) &&
        !rule.worksOnPublicHolidays
      ) {
        continue;
      }

      const dailyMinimum =
        typeof rule.dailyMinimumStaff?.get === "function"
          ? rule.dailyMinimumStaff.get(day)
          : rule.dailyMinimumStaff?.[day];

      const requiredStaff =
        dailyMinimum ?? rule.minimumStaff ?? 1;

      const eligibleEmployees = new Set(
        activeAssignments
          .filter(item =>
            getId(item.brand) ===
              getId(assignment.brand) &&
            getId(item.process) ===
              getId(assignment.process)
          )
          .map(item => getId(item.employee))
      );

      const available = activeEmployees.filter(item => {

        const id = getId(item);

        if (id === employeeId) return false;

        if (!eligibleEmployees.has(id)) return false;

        if (weeklyOffs[id]?.includes(key)) return false;

        if (hasApprovedLeave(id, date)) return false;

        const preserved = preservedMap.get(
          `${id}_${key}`
        );

        if (preserved) {

          if (preserved.status !== "Working") {
            return false;
          }

          const eligibleAssignmentIds =
            activeAssignments
              .filter(a =>
                getId(a.employee) === id &&
                getId(a.brand) === getId(assignment.brand) &&
                getId(a.process) === getId(assignment.process)
              )
              .map(a => getId(a));

          if (
            !preserved.assignments?.some(
              a => eligibleAssignmentIds.includes(getId(a))
            )
          ) {
            return false;
          }
        }

        return true;

      }).length;

      if (available < requiredStaff) {

        risk += requiredStaff - available;
      }
    }

    return risk;
  }

  // 3. Group dates into calendar weeks

  const weeks = {};

  for (const date of dates) {

    const monday = new Date(date);

    monday.setUTCDate(
      date.getUTCDate() -
      ((date.getUTCDay() + 6) % 7)
    );

    const key = dateKey(monday);

    if (!weeks[key]) {

      weeks[key] = Array.from(
        { length: 7 },
        (_, index) => {
          const weekDate = new Date(monday);

          weekDate.setUTCDate(
            monday.getUTCDate() + index
          );

          return weekDate;
        }
      );
    }
  }

  // 4. Identify flexible employees

  const flexibleEmployees = activeEmployees.filter(
    employee =>
      employee.weeklyOffMode === "Flexible" &&
      !employee.weeklyOff?.length
  );

  // 5. Allocate weekly offs

  for (const weekDates of Object.values(weeks)) {

    const currentMonthDates = weekDates.filter(
      date => date >= startDate && date < nextMonth
    );

    for (const employee of flexibleEmployees) {

      const employeeId = getId(employee);

      // Check current and adjacent month offs

      const alreadyHasOff = weekDates.some(date => {

        const key = dateKey(date);

        if (weeklyOffs[employeeId].includes(key)) {
          return true;
        }

        const adjacent = adjacentMap.get(
          `${employeeId}_${key}`
        );

        return isAllocatedOff(adjacent);
      });

      if (alreadyHasOff) continue;

      const preferredDays =
        employee.preferences?.preferredDaysOff || [];

      // Find eligible dates in the selected month

      const candidates = currentMonthDates
        .filter(date => {

          const key = dateKey(date);

          return (
            !hasApprovedLeave(employeeId, date) &&
            !holidayDates.has(key) &&
            !preservedMap.has(`${employeeId}_${key}`)
          );
        })
        .map(date => {

          const key = dateKey(date);
          const day = DAYS[date.getUTCDay()];

          return {
            date: key,
            day,

            coverageRisk: calculateCoverageRisk(
              employeeId,
              date
            ),

            employeesOff: offCounts[key] || 0,

            preferred: preferredDays.includes(day)
          };
        })
        .sort((a, b) =>
          a.coverageRisk - b.coverageRisk ||
          a.employeesOff - b.employeesOff ||
          Number(b.preferred) - Number(a.preferred) ||
          a.date.localeCompare(b.date)
        );

      if (candidates.length === 0) {

        warnings.push({
          employee: employee.name,
          employeeId: employee.employeeId,
          type: "WEEKLY_OFF_NOT_ALLOCATED",
          weekStart: dateKey(weekDates[0]),
          weekEnd: dateKey(weekDates[6]),
          message: "No eligible weekly off date found."
        });

        continue;
      }

      const selected = candidates[0];

      addWeeklyOff(employeeId, selected.date);

      if (selected.coverageRisk > 0) {

        warnings.push({
          employee: employee.name,
          employeeId: employee.employeeId,
          date: selected.date,
          type: "WEEKLY_OFF_COVERAGE_RISK",
          potentialShortage: selected.coverageRisk,
          message:
            "Allocated weekly off may cause staffing shortage."
        });
      }
    }
  }

  // 6. Sort allocated dates

  for (const employeeId of Object.keys(weeklyOffs)) {

    weeklyOffs[employeeId].sort();
  }

  // 7. Return allocation summary

  return {

    weeklyOffs,

    dailyOffDistribution: offCounts,

    totalEmployees: activeEmployees.length,

    flexibleEmployees: flexibleEmployees.length,

    fixedEmployees:
      activeEmployees.length - flexibleEmployees.length,

    totalCalendarWeeks:
      Object.keys(weeks).length,

    totalWarnings: warnings.length,

    warnings
  };
}

module.exports = { distributeWeeklyOffs };