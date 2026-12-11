const Roster = require("../models/Roster");

const {
  generateRoster
} = require("./rosterGenerator");

const {
  validateRoster
} = require("./conflictValidator");

// Check whether leave affects employee availability
function isApprovedLeave(leave) {
  return (
    leave &&
    leave.status === "Approved" &&
    [
      "Planned Leave",
      "Comp Off",
      "Unavailable"
    ].includes(leave.leaveType)
  );
}

// Identify all months covered by a leave record
function getAffectedMonths(leave) {
  if (!isApprovedLeave(leave)) {
    return [];
  }

  const start = new Date(leave.startDate);
  const end = new Date(leave.endDate);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return [];
  }

  const months = [];

  const current = new Date(
    Date.UTC(
      start.getUTCFullYear(),
      start.getUTCMonth(),
      1
    )
  );

  while (current <= end) {
    months.push({
      month: current.getUTCMonth() + 1,
      year: current.getUTCFullYear()
    });

    current.setUTCMonth(
      current.getUTCMonth() + 1
    );
  }

  return months;
}

// Compare previous and updated leave availability
function availabilityChanged(
  previousLeave,
  updatedLeave
) {
  const previousApproved =
    isApprovedLeave(previousLeave);

  const updatedApproved =
    isApprovedLeave(updatedLeave);

  if (!previousApproved && !updatedApproved) {
    return false;
  }

  if (previousApproved !== updatedApproved) {
    return true;
  }

  return (
    String(
      previousLeave.employee?._id ||
      previousLeave.employee
    ) !==
    String(
      updatedLeave.employee?._id ||
      updatedLeave.employee
    ) ||

    previousLeave.leaveType !==
      updatedLeave.leaveType ||

    new Date(previousLeave.startDate).getTime() !==
      new Date(updatedLeave.startDate).getTime() ||

    new Date(previousLeave.endDate).getTime() !==
      new Date(updatedLeave.endDate).getTime()
  );
}

// Regenerate affected monthly rosters
async function regenerateAffectedRosters(
  previousLeave = null,
  updatedLeave = null
) {
  if (
    !availabilityChanged(
      previousLeave,
      updatedLeave
    )
  ) {
    return {
      triggered: false,
      message: "Employee availability has not changed.",
      affectedMonths: [],
      results: []
    };
  }

  const monthMap = new Map();

  const affectedMonths = [
    ...getAffectedMonths(previousLeave),
    ...getAffectedMonths(updatedLeave)
  ];

  // Remove duplicate months
  for (const item of affectedMonths) {
    monthMap.set(
      `${item.year}-${item.month}`,
      item
    );
  }

  const uniqueMonths = [
    ...monthMap.values()
  ].sort(
    (a, b) =>
      a.year - b.year ||
      a.month - b.month
  );

  const results = [];

  for (const { month, year } of uniqueMonths) {
    try {
      const startDate = new Date(
        Date.UTC(year, month - 1, 1)
      );

      const endDate = new Date(
        Date.UTC(year, month, 1)
      );

      const dateFilter = {
        date: {
          $gte: startDate,
          $lt: endDate
        }
      };

      const totalRecords =
        await Roster.countDocuments(
          dateFilter
        );

      // Do not generate months that do not exist
      if (totalRecords === 0) {
        results.push({
          month,
          year,
          status: "Skipped",
          message: "No existing roster found."
        });

        continue;
      }

      const publishedRecords =
        await Roster.countDocuments({
          ...dateFilter,
          publicationStatus: "Published"
        });

      // Protect published rosters
      if (publishedRecords > 0) {
        const validation =
          await validateRoster(month, year);

        results.push({
          month,
          year,
          status: "Manager Review Required",

          message:
            "Published roster was not modified. " +
            "Review and unpublish before regeneration.",

          publishedRecords,
          totalConflicts:
            validation.totalConflicts,

          isValid: validation.isValid
        });

        continue;
      }

      // Regenerate draft roster
      const generation =
        await generateRoster(month, year);

      results.push({
        month,
        year,
        status: "Regenerated",

        message:
          "Draft roster regenerated successfully.",

        generatedRecords:
          generation.generatedRecords,

        preservedRecords:
          generation.preservedRecords,

        totalRosterRecords:
          generation.totalRosterRecords,

        totalConflicts:
          generation.totalConflicts,

        shiftOverlapConflicts:
          generation.shiftOverlapConflicts,

        totalPreferenceWarnings:
          generation.totalPreferenceWarnings,

        isValid: generation.isValid
      });

    } catch (error) {
      results.push({
        month,
        year,
        status: "Failed",
        message: error.message
      });
    }
  }

  const regeneratedMonths = results.filter(
    item => item.status === "Regenerated"
  ).length;

  const reviewRequiredMonths = results.filter(
    item =>
      item.status === "Manager Review Required"
  ).length;

  const skippedMonths = results.filter(
    item => item.status === "Skipped"
  ).length;

  const failedMonths = results.filter(
    item => item.status === "Failed"
  ).length;

  return {
    triggered: true,

    message:
      "Automatic roster regeneration check completed.",

    affectedMonths: uniqueMonths,

    totalAffectedMonths:
      uniqueMonths.length,

    regeneratedMonths,
    reviewRequiredMonths,
    skippedMonths,
    failedMonths,

    results
  };
}

module.exports = {
  regenerateAffectedRosters,
  getAffectedMonths,
  availabilityChanged
};