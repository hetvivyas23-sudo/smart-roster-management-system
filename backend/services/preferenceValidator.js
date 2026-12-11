const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

// Create a common preference warning
function createWarning(type, employee, date, details) {

  return {
    type,
    severity: "Medium",
    category: "Preference",
    isMandatory: false,
    employee: employee.name,
    employeeId: employee.employeeId,
    date,
    ...details
  };
}

// Validate employee preferences
function validatePreferences(
  rosters,
  employees,
  assignments,
  rules
) {

  const warnings = [];

  const employeeMap = new Map(
    employees.map(item => [
      item._id.toString(),
      item
    ])
  );

  const assignmentMap = new Map(
    assignments.map(item => [
      item._id.toString(),
      item
    ])
  );

  const ruleMap = new Map(
    rules
      .filter(rule => rule.brand && rule.process)
      .map(rule => [
        (rule.brand._id || rule.brand).toString() +
        "_" +
        (rule.process._id || rule.process).toString(),
        rule
      ])
  );

  // Check each roster record

  for (const roster of rosters) {

    if (roster.status !== "Working") {
      continue;
    }

    const employeeId =
      (roster.employee._id || roster.employee)
        .toString();

    const employee = employeeMap.get(employeeId);

    if (!employee || !employee.preferences) {
      continue;
    }

    const preferences = employee.preferences;

    const date = new Date(roster.date);

    const dateString =
      date.toISOString().slice(0, 10);

    const dayName = days[date.getUTCDay()];

    // 1. Preferred day off

    if (
      preferences.preferredDaysOff?.includes(dayName)
    ) {

      warnings.push(
        createWarning(
          "PREFERRED_DAY_OFF_VIOLATION",
          employee,
          dateString,
          {
            day: dayName,
            message:
              "Employee is scheduled on a preferred day off"
          }
        )
      );
    }

    // 2. Preferred working days

    else if (
      preferences.preferredWorkingDays?.length > 0 &&
      !preferences.preferredWorkingDays.includes(dayName)
    ) {

      warnings.push(
        createWarning(
          "PREFERRED_WORKING_DAY_MISMATCH",
          employee,
          dateString,
          {
            actualDay: dayName,
            preferredDays:
              preferences.preferredWorkingDays,

            message:
              "Employee is working outside preferred working days"
          }
        )
      );
    }

    // Convert preferred IDs into strings

    const preferredBrands = (
      preferences.preferredBrands || []
    ).map(item => item.toString());

    const preferredProcesses = (
      preferences.preferredProcesses || []
    ).map(item => item.toString());

    // 3. Check assignment preferences

    for (const assignmentId of roster.assignments) {

      const id =
        (assignmentId._id || assignmentId).toString();

      const assignment = assignmentMap.get(id);

      if (
        !assignment ||
        assignment.employee.toString() !== employeeId ||
        !assignment.brand?.isActive ||
        !assignment.process?.isActive
      ) {
        continue;
      }

      const brandId =
        assignment.brand._id.toString();

      const processId =
        assignment.process._id.toString();

      const brandName = assignment.brand.brandName;

      const processName =
        assignment.process.processName;

      // 4. Preferred brand

      if (
        preferredBrands.length > 0 &&
        !preferredBrands.includes(brandId)
      ) {

        warnings.push(
          createWarning(
            "PREFERRED_BRAND_MISMATCH",
            employee,
            dateString,
            {
              brand: brandName,
              process: processName,
              message:
                "Assigned brand is outside employee preferences"
            }
          )
        );
      }

      // 5. Preferred process

      if (
        preferredProcesses.length > 0 &&
        !preferredProcesses.includes(processId)
      ) {

        warnings.push(
          createWarning(
            "PREFERRED_PROCESS_MISMATCH",
            employee,
            dateString,
            {
              brand: brandName,
              process: processName,
              message:
                "Assigned process is outside employee preferences"
            }
          )
        );
      }

      // 6. Preferred shift timings

      const rule = ruleMap.get(
        brandId + "_" + processId
      );

      if (!rule) {
        continue;
      }

      const shiftStart =
        rule.shiftStart || "09:00";

      const shiftEnd =
        rule.shiftEnd || "18:00";

      const startMismatch =
        preferences.preferredShiftStart &&
        preferences.preferredShiftStart !== shiftStart;

      const endMismatch =
        preferences.preferredShiftEnd &&
        preferences.preferredShiftEnd !== shiftEnd;

      if (startMismatch || endMismatch) {

        warnings.push(
          createWarning(
            "PREFERRED_SHIFT_MISMATCH",
            employee,
            dateString,
            {
              brand: brandName,
              process: processName,

              preferredShiftStart:
                preferences.preferredShiftStart,

              preferredShiftEnd:
                preferences.preferredShiftEnd,

              actualShiftStart: shiftStart,
              actualShiftEnd: shiftEnd,

              message:
                "Assigned shift differs from employee preference"
            }
          )
        );
      }
    }
  }

  return warnings;
}

module.exports = {
  validatePreferences
};