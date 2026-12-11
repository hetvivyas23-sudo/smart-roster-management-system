// Convert HH:MM time into minutes
function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
}

// Convert a shift into an absolute time interval
function getShiftInterval(date, startTime, endTime) {

  const dateStart = new Date(date);

  dateStart.setUTCHours(0, 0, 0, 0);

  const start = timeToMinutes(startTime);
  let end = timeToMinutes(endTime);

  // Handle overnight shifts
  if (end < start) {
    end += 24 * 60;
  }

  return {
    start: dateStart.getTime() + start * 60000,
    end: dateStart.getTime() + end * 60000
  };
}

// Check whether two shifts overlap
function shiftsOverlap(first, second) {

  return (
    first.start < second.end &&
    second.start < first.end
  );
}

// Validate employee shift assignments
function validateShifts(rosters, assignments, rules) {

  const conflicts = [];
  const employeeShifts = new Map();

  // 1. Collect employee shift details
  for (const roster of rosters) {

    if (roster.status !== "Working") {
      continue;
    }

    const employeeId =
      roster.employee._id?.toString() ||
      roster.employee.toString();

    for (const assignmentId of roster.assignments) {

      const id =
        assignmentId._id?.toString() ||
        assignmentId.toString();

      const assignment = assignments.find(
        item => item._id.toString() === id
      );

      if (
        !assignment ||
        assignment.employee.toString() !== employeeId ||
        !assignment.brand?.isActive ||
        !assignment.process?.isActive
      ) {
        continue;
      }

      // Find the working rule
      const rule = rules.find(item => {

        const brandId =
          item.brand?._id?.toString() ||
          item.brand?.toString();

        const processId =
          item.process?._id?.toString() ||
          item.process?.toString();

        return (
          brandId === assignment.brand._id.toString() &&
          processId === assignment.process._id.toString()
        );
      });

      if (!rule || rule.isActive === false) {
        continue;
      }

      const shiftStart = rule.shiftStart || "09:00";
      const shiftEnd = rule.shiftEnd || "18:00";

      const interval = getShiftInterval(
        roster.date,
        shiftStart,
        shiftEnd
      );

      const shift = {
        rosterId: roster._id,
        assignmentId: assignment._id.toString(),
        employee: employeeId,
        date: new Date(roster.date)
          .toISOString()
          .slice(0, 10),

        brand: assignment.brand.brandName,
        process: assignment.process.processName,

        shiftStart,
        shiftEnd,

        allowParallelWork:
          rule.allowParallelWork !== false,

        start: interval.start,
        end: interval.end
      };

      if (!employeeShifts.has(employeeId)) {
        employeeShifts.set(employeeId, []);
      }

      employeeShifts.get(employeeId).push(shift);
    }
  }

  // 2. Compare shifts for each employee
  for (const [employeeId, shifts] of employeeShifts) {

    shifts.sort((a, b) => a.start - b.start);

    for (let i = 0; i < shifts.length; i++) {

      for (let j = i + 1; j < shifts.length; j++) {

        const first = shifts[i];
        const second = shifts[j];

        // Remaining shifts cannot overlap
        if (second.start >= first.end) {
          break;
        }

        // Ignore duplicate references to the same assignment
        if (
          first.assignmentId === second.assignmentId &&
          first.date === second.date
        ) {
          continue;
        }

        // Check overlap
        if (!shiftsOverlap(first, second)) {
          continue;
        }

        // Both processes must permit parallel work
        if (
          first.allowParallelWork &&
          second.allowParallelWork
        ) {
          continue;
        }

        // Calculate overlapping duration
        const overlapStart = Math.max(
          first.start,
          second.start
        );

        const overlapEnd = Math.min(
          first.end,
          second.end
        );

        const overlapMinutes =
          (overlapEnd - overlapStart) / 60000;

        // Record shift conflict
        conflicts.push({
          type: "SHIFT_OVERLAP",
          severity: "High",
          employee: employeeId,
          date: first.date,

          firstAssignment: {
            date: first.date,
            brand: first.brand,
            process: first.process,
            shiftStart: first.shiftStart,
            shiftEnd: first.shiftEnd
          },

          secondAssignment: {
            date: second.date,
            brand: second.brand,
            process: second.process,
            shiftStart: second.shiftStart,
            shiftEnd: second.shiftEnd
          },

          overlapMinutes,

          overlapHours:
            Number((overlapMinutes / 60).toFixed(2)),

          message:
            "Employee has incompatible overlapping shifts"
        });
      }
    }
  }

  return conflicts;
}

module.exports = {
  validateShifts
};