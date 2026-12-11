
const Roster = require("../models/Roster");
const { validateRoster } = require("./conflictValidator");

// Validate month and year
function getMonthRange(month, year) {
    month = Number(month);
    year = Number(year);

    if (
        !Number.isInteger(month) ||
        !Number.isInteger(year) ||
        month < 1 ||
        month > 12 ||
        year < 2000 ||
        year > 2100
    ) {
        throw new Error("Invalid month or year");
    }

    return {
        month,
        year,
        startDate: new Date(Date.UTC(year, month - 1, 1)),
        endDate: new Date(Date.UTC(year, month, 1))
    };
}

// Publish monthly roster
async function publishRoster(month, year) {
    const range = getMonthRange(month, year);

    const filter = {
        date: {
            $gte: range.startDate,
            $lt: range.endDate
        }
    };

    const totalRecords = await Roster.countDocuments(filter);

    if (totalRecords === 0) {
        return {
            success: false,
            message: "No roster found. Generate the roster first."
        };
    }

    // Validate roster before publication
    const validation = await validateRoster(
        range.month,
        range.year
    );

    // Mandatory conflicts prevent publication
    if (!validation.isValid) {
        return {
            success: false,
            message: "Publication blocked. Resolve mandatory conflicts first.",
            month: range.month,
            year: range.year,
            totalConflicts: validation.totalConflicts,
            highSeverityConflicts: validation.highSeverityConflicts,
            mediumSeverityConflicts: validation.mediumSeverityConflicts,
            totalPreferenceWarnings: validation.totalPreferenceWarnings,
            conflictSummary: validation.conflictSummary,
            publicationAllowed: false
        };
    }

    // Publish all roster records for the month
    const result = await Roster.updateMany(
        filter,
        {
            $set: {
                publicationStatus: "Published"
            }
        }
    );

    return {
        success: true,
        message: "Monthly roster published successfully",
        month: range.month,
        year: range.year,
        totalRosterRecords: totalRecords,
        publishedRecords: result.modifiedCount,
        publicationStatus: "Published",
        totalPreferenceWarnings: validation.totalPreferenceWarnings,
        publicationAllowed: true
    };
}

// Unpublish monthly roster
async function unpublishRoster(month, year) {
    const range = getMonthRange(month, year);

    const filter = {
        date: {
            $gte: range.startDate,
            $lt: range.endDate
        }
    };

    const totalRecords = await Roster.countDocuments(filter);

    if (totalRecords === 0) {
        return {
            success: false,
            message: "No roster found for the selected month"
        };
    }

    const result = await Roster.updateMany(
        filter,
        {
            $set: {
                publicationStatus: "Draft"
            }
        }
    );

    return {
        success: true,
        message: "Monthly roster unpublished successfully",
        month: range.month,
        year: range.year,
        totalRosterRecords: totalRecords,
        updatedRecords: result.modifiedCount,
        publicationStatus: "Draft"
    };
}

// Get monthly publication status
async function getPublicationStatus(month, year) {
    const range = getMonthRange(month, year);

    const filter = {
        date: {
            $gte: range.startDate,
            $lt: range.endDate
        }
    };

    const totalRecords = await Roster.countDocuments(filter);

    const publishedRecords = await Roster.countDocuments({
        ...filter,
        publicationStatus: "Published"
    });

    const draftRecords = await Roster.countDocuments({
        ...filter,
        publicationStatus: "Draft"
    });

    let publicationStatus = "Draft";

    if (totalRecords === 0) {
        publicationStatus = "Not Generated";
    } else if (publishedRecords === totalRecords) {
        publicationStatus = "Published";
    } else if (publishedRecords > 0) {
        publicationStatus = "Partially Published";
    }

    return {
        success: true,
        month: range.month,
        year: range.year,
        totalRosterRecords: totalRecords,
        publishedRecords,
        draftRecords,
        publicationStatus
    };
}

module.exports = {
    publishRoster,
    unpublishRoster,
    getPublicationStatus
};
