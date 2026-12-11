require("dotenv").config();

const mongoose = require("mongoose");
const assert = require("node:assert/strict");

const Employee = require("../models/Employee");
const Pod = require("../models/Pod");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const Assignment = require("../models/Assignment");
const WorkingRule = require("../models/WorkingRule");

require("../models/Leave");
require("../models/Holiday");

const Roster = require("../models/Roster");

const {
    generateRoster
} = require("../services/rosterGenerator");

const {
    validateRoster
} = require("../services/conflictValidator");

const {
    publishRoster,
    unpublishRoster,
    getPublicationStatus
} = require("../services/publicationService");

const TEST_DATABASE =
    `roster_publication_test_${Date.now()}`;

const MONTH = 2;
const YEAR = 2027;

async function runTest() {

    let connected = false;

    try {

        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing.");
        }

        // Connect to a separate test database

        await mongoose.connect(
            process.env.MONGO_URI,
            {
                dbName: TEST_DATABASE
            }
        );

        connected = true;

        assert.equal(
            mongoose.connection.name,
            TEST_DATABASE
        );

        console.log("\nConnected to isolated test database");
        console.log("Database:", TEST_DATABASE);

        // Create test pod

        const pod = await Pod.create({
            podName: "Test Pod",
            isActive: true
        });

        // Create test employee

        const employee = await Employee.create({
            employeeId: "TEST001",
            name: "Test Employee",
            email: "test@example.com",
            role: "Employee",
            pod: pod._id,
            weeklyOffMode: "Fixed",
            weeklyOff: ["Sunday"],
            isActive: true
        });

        // Create test brand

        const brand = await Brand.create({
            brandName: "Test Brand",
            description: "Publication testing",
            isActive: true
        });

        // Create test process

        const testProcess = await Process.create({
            processName: "Customer Support",
            shortCode: "TCS",
            isActive: true
        });

        // Assign employee to brand and process

        await Assignment.create({
            employee: employee._id,
            brand: brand._id,
            process: testProcess._id,
            isActive: true
        });

        // Create compatible working rules

        await WorkingRule.create({
            brand: brand._id,
            process: testProcess._id,

            workingDays: [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday"
            ],

            worksOnPublicHolidays: false,
            minimumStaff: 1,
            shiftStart: "09:00",
            shiftEnd: "18:00",
            allowParallelWork: true,
            isActive: true
        });

        console.log("\nTest data created successfully");

        // TEST 1: Generate roster

        console.log("\nTEST 1: Generate roster");

        await generateRoster(MONTH, YEAR);

        const initialStatus =
            await getPublicationStatus(MONTH, YEAR);

        assert.equal(
            initialStatus.totalRosterRecords,
            28
        );

        assert.equal(
            initialStatus.publicationStatus,
            "Draft"
        );

        console.log("PASS: 28 draft records generated");

        // TEST 2: Validate roster

        console.log("\nTEST 2: Validate roster");

        const validation =
            await validateRoster(MONTH, YEAR);

        console.log(
            "Mandatory conflicts:",
            validation.totalConflicts
        );

        console.log(
            "Preference warnings:",
            validation.totalPreferenceWarnings
        );

        assert.equal(validation.isValid, true);
        assert.equal(validation.totalConflicts, 0);

        console.log("PASS: Roster is valid");

        // TEST 3: Publish valid roster

        console.log("\nTEST 3: Publish valid roster");

        const publication =
            await publishRoster(MONTH, YEAR);

        assert.equal(publication.success, true);

        console.log(publication.message);
        console.log("PASS: Publication successful");

        // TEST 4: Verify publication status

        console.log("\nTEST 4: Verify publication status");

        const publishedStatus =
            await getPublicationStatus(MONTH, YEAR);

        assert.equal(
            publishedStatus.publicationStatus,
            "Published"
        );

        assert.equal(
            publishedStatus.publishedRecords,
            28
        );

        assert.equal(
            publishedStatus.draftRecords,
            0
        );

        console.log("Published records: 28");
        console.log("Draft records: 0");
        console.log("PASS: Publication status verified");

        // TEST 5: Unpublish roster

        console.log("\nTEST 5: Unpublish roster");

        const unpublication =
            await unpublishRoster(MONTH, YEAR);

        assert.equal(unpublication.success, true);

        const draftStatus =
            await getPublicationStatus(MONTH, YEAR);

        assert.equal(
            draftStatus.publicationStatus,
            "Draft"
        );

        assert.equal(draftStatus.draftRecords, 28);

        console.log("PASS: Roster returned to Draft");

        // TEST 6: Introduce a staffing conflict

        console.log("\nTEST 6: Introduce staffing conflict");

        const workingRoster = await Roster.findOne({
            employee: employee._id,
            status: "Working"
        });

        assert.ok(workingRoster);

        workingRoster.status = "Comp Off";
        workingRoster.assignments = [];
        workingRoster.isManuallyEdited = true;
        workingRoster.remarks =
            "Testing mandatory staffing conflict";

        await workingRoster.save();

        const invalidValidation =
            await validateRoster(MONTH, YEAR);

        assert.equal(invalidValidation.isValid, false);

        assert.ok(
            invalidValidation.totalConflicts > 0
        );

        console.log(
            "Mandatory conflicts:",
            invalidValidation.totalConflicts
        );

        console.log("PASS: Staffing conflict detected");

        // TEST 7: Block invalid publication

        console.log("\nTEST 7: Block invalid publication");

        const blockedPublication =
            await publishRoster(MONTH, YEAR);

        assert.equal(
            blockedPublication.success,
            false
        );

        const finalStatus =
            await getPublicationStatus(MONTH, YEAR);

        assert.equal(
            finalStatus.publicationStatus,
            "Draft"
        );

        assert.equal(
            finalStatus.publishedRecords,
            0
        );

        console.log(blockedPublication.message);

        console.log(
            "PASS: Invalid publication prevented"
        );

        console.log("\n==============================");
        console.log("ALL 7 PUBLICATION TESTS PASSED");
        console.log("==============================");

    } catch (error) {

        console.error("\nTEST FAILED:", error.message);

        process.exitCode = 1;

    } finally {

        // Delete only the isolated test database

        try {

            if (
                connected &&
                mongoose.connection.readyState === 1 &&
                mongoose.connection.name === TEST_DATABASE &&
                TEST_DATABASE.startsWith(
                    "roster_publication_test_"
                )
            ) {

                await mongoose.connection.dropDatabase();

                console.log(
                    "\nTemporary test database removed"
                );
            }

        } catch (cleanupError) {

            console.error(
                "Test database cleanup failed:",
                cleanupError.message
            );

            process.exitCode = 1;

        } finally {

            await mongoose.disconnect();

            console.log("MongoDB disconnected");
        }
    }
}

runTest();