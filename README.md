# Smart Roster Management System

A full-stack workforce scheduling and roster management application developed for the DATASTRAW AI Internship Assessment.

The system automates monthly roster generation while considering employee availability, brand-specific working rules, staffing requirements, shift compatibility, employee preferences, public holidays and weekly offs.

## Live Application

- Frontend: Deployment pending (Vercel)
- Backend: Deployment pending (Render)
- Database: MongoDB Atlas
- Demo Video: Coming soon

## Project Overview

Managing employees across multiple pods, brands and processes can be challenging when each operation has different staffing requirements, working schedules and employee availability.

The Smart Roster Management System provides a centralized platform for managers to generate, review, modify, validate and publish monthly employee rosters.

It identifies scheduling conflicts, recommends eligible replacements and analyzes the impact of employee availability changes across multiple brands and processes.

## Key Features

### 1. Employee and Master Data Management

- Employee management with active and inactive status.
- Multiple pods with assigned pod leads.
- Brand and process management.
- Employee-to-brand and process assignments.
- Fixed and flexible weekly off configurations.
- Employee scheduling preferences.

### 2. Configurable Working Rules

- Brand-specific and process-specific working schedules.
- Operations running throughout the year.
- Configurable working days.
- Public holiday working policies.
- Minimum staffing requirements.
- Day-specific minimum staffing overrides.
- Configurable shift start and end times.
- Parallel work compatibility.

### 3. Automated Monthly Roster Generation

- Generates daily schedules for the selected month and year.
- Considers employee assignments and availability.
- Respects approved leaves and mandatory weekly offs.
- Checks public holiday working policies.
- Prioritizes minimum staffing requirements.
- Avoids incompatible shift overlaps.
- Considers employee preferences.
- Preserves manually edited and published roster records.

### 4. Conflict Detection

The system identifies scheduling issues such as:

- Missing staffing coverage.
- Insufficient staffing.
- Incompatible shift overlaps.
- Approved leave conflicts.
- Mandatory weekly off conflicts.
- Invalid employee assignments.
- Working rule violations.
- Employee preference violations.

Mandatory conflicts and preference warnings are displayed separately.

### 5. Conflict Resolution

- Recommends eligible replacement employees.
- Checks employee availability and assignments.
- Checks shift compatibility.
- Considers existing employee workload.
- Ranks replacement suggestions using preference scores.
- Allows managers to apply suitable replacements.

### 6. Cross-Brand Impact Analysis

When a manager modifies an employee's roster, the system analyzes the impact on affected brands and processes.

The impact analysis displays:

- Affected brands and processes.
- Staffing coverage before the change.
- Staffing coverage after the change.
- Newly introduced staffing shortages.
- Improved or reduced coverage.
- Severity of the impact.

### 7. Automatic Roster Regeneration

Changes in approved employee availability can trigger automatic regeneration of affected draft monthly rosters.

The system:

- Identifies affected months.
- Regenerates eligible draft rosters.
- Preserves manual roster modifications.
- Flags published rosters for manager review.
- Revalidates staffing and scheduling conflicts.

### 8. Fair Weekly Off Distribution

The system supports two weekly off modes:

- Fixed: Employees have predefined mandatory weekly off days.
- Flexible: Weekly offs are automatically allocated.

Flexible weekly off allocation considers:

- Minimum staffing requirements.
- Employee availability.
- Existing weekly off distribution.
- Employee preferences.
- Cross-month calendar weeks.
- Existing protected roster records.

The dashboard displays weekly off allocation statistics,
missing weekly offs, fairness warnings and satisfaction
percentage for evaluated employee-weeks.

### 9. Leave and Compensatory Off Management

- Planned leave management.
- Compensatory off management.
- Employee unavailability management.
- Pending, approved and rejected leave statuses.
- Date-range-based availability tracking.

### 10. Roster Publication

- Draft and Published roster states.
- Mandatory validation before publication.
- Publication blocked when mandatory conflicts exist.
- Protection against editing published roster records.
- Unpublish functionality for manager revisions.

### 11. Multiple Roster Views

Managers can view and filter monthly rosters by:

- Entire company.
- Pod.
- Brand.
- Process.
- Individual employee.
- Attendance status.
- Month and year.

### 12. Excel Export

- Export complete monthly rosters to Excel.
- Export filtered roster records.
- Includes employee, pod, attendance and assignment details.
- Supports offline reporting and review.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React.js, Vite |
| Styling | CSS |
| Routing | React Router |
| Icons | Lucide React |
| API Communication | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Excel Export | write-excel-file |
| API Testing | Postman |
| Version Control | Git and GitHub |
| Frontend Deployment | Vercel (planned) |
| Backend Deployment | Render (planned) |

## System Architecture

```mermaid
flowchart TD
    A[Manager Interface] --> B[React Frontend]
    B --> C[Axios REST API]
    C --> D[Node.js and Express Backend]

    D --> E[Roster Generation Engine]
    D --> F[Conflict Validation Engine]
    D --> G[Impact Analysis Engine]
    D --> H[Replacement Recommendation Engine]
    D --> I[Weekly Off Allocation Engine]
    D --> J[Automatic Regeneration Engine]
    D --> K[Publication Service]

    E --> L[MongoDB Atlas]
    F --> L
    G --> L
    H --> L
    I --> L
    J --> L
    K --> L
    D --> L
```

The application follows a modular client-server architecture.

The frontend provides the manager interface, while the backend
handles scheduling logic, validation, database operations and
roster management through REST APIs.

## Database Design

The application uses nine main MongoDB collections.

| Collection | Purpose |
|------------|---------|
| Employees | Employee details, preferences and weekly offs |
| Pods | Team structure and pod leads |
| Brands | Client brand information |
| Processes | Operational process information |
| Assignments | Employee-brand-process relationships |
| WorkingRules | Scheduling and staffing requirements |
| Leaves | Leave, comp off and availability information |
| Holidays | Public holiday calendar |
| Rosters | Daily employee schedules and publication status |

## Sample Dataset

The demonstration uses synthetic employee and operational data.

| Data | Count |
|------|------:|
| Employees | 35 |
| Pods | 5 |
| Brands | 25 |
| Processes | 4 |
| Employee Assignments | 111 |
| Working Rules | 100 |
| Leave Records | 7 |
| Public Holidays | 4 |
| Fixed Weekly Off Employees | 25 |
| Flexible Weekly Off Employees | 10 |

### Operational Processes

- Customer Support
- Order Management
- Returns and Refunds
- Quality Assurance

### Brand Assignment Distribution

- 19 brands managed by a single employee.
- 6 brands managed by multiple employees.
- Approximately 76% single-employee brands.
- Approximately 24% multi-employee brands.
- Cross-brand employee assignments are included.

This distribution approximates the assessment's 80/20
brand assignment requirement.

## Roster Generation Approach

The scheduling engine uses a rule-based, constraint-aware
greedy scheduling approach.

### Generation Workflow

1. Retrieve active employees, assignments and working rules.
2. Retrieve approved leaves and public holidays.
3. Identify protected manual and published roster records.
4. Allocate fixed and flexible weekly offs.
5. Identify operational requirements for each date.
6. Prioritize brand-process combinations with limited coverage.
7. Identify available and eligible employees.
8. Check shift compatibility.
9. Rank employees using preferences and existing workload.
10. Allocate assignments according to staffing requirements.
11. Save generated roster records.
12. Validate the completed monthly roster.
13. Report mandatory conflicts and preference warnings.

### Mandatory Constraints

- Employee availability.
- Approved leaves and compensatory offs.
- Mandatory weekly offs.
- Valid employee assignments.
- Brand-process working rules.
- Public holiday policies.
- Minimum staffing requirements.
- Shift compatibility.

When staffing requirements cannot be satisfied, the system
reports conflicts rather than silently ignoring the shortage.

### Employee Preferences

- Preferred days off.
- Preferred working days.
- Preferred shift timings.
- Preferred brands.
- Preferred processes.

Employee preferences are treated as soft constraints.
Mandatory operational requirements take priority.

## Project Structure

```text
smart-roster-management-system/
|
|-- backend/
|   |-- models/
|   |-- routes/
|   |-- services/
|   |-- scripts/
|   |-- .env.example
|   |-- .gitignore
|   |-- package.json
|   |-- package-lock.json
|   |-- server.js
|
|-- frontend/
|   |-- public/
|   |-- src/
|   |   |-- assets/
|   |   |-- components/
|   |   |-- pages/
|   |   |-- services/
|   |   |-- styles/
|   |   |-- utils/
|   |   |-- App.jsx
|   |   |-- main.jsx
|   |-- .env.example
|   |-- .gitignore
|   |-- package.json
|   |-- package-lock.json
|   |-- vite.config.js
|
|-- .gitignore
|-- README.md
```

## Installation and Local Setup

### Prerequisites

- Node.js compatible with the installed Vite version
  (Node.js 22.12+ recommended).
- npm.
- Git.
- MongoDB Atlas account or a MongoDB instance.
- VS Code or another code editor.

### Step 1: Clone the Repository

```bash
git clone https://github.com/hetvivyas23-sudo/smart-roster-management-system.git
cd smart-roster-management-system
```

### Step 2: Install Backend Dependencies

```bash
cd backend
npm ci
```

### Step 3: Configure Backend Environment Variables

Create a `.env` file inside the backend directory using
`backend/.env.example` as a reference.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
FRONTEND_URL=http://localhost:5173
```

Replace the MongoDB connection string with your own credentials.

Do not commit the actual `.env` file to GitHub.

### Step 4: Initialize Sample Data

Use a separate development database.

Run the following commands from the backend directory:

```bash
node scripts/seedData.js
node scripts/updateShifts.js
node scripts/updatePreferences.js
node scripts/updateCrossBrandAssignments.js
node scripts/updateWeeklyOffModes.js
```

These scripts initialize the demonstration dataset and
configure scheduling scenarios.

### Step 5: Start the Backend

```bash
node server.js
```

Backend URL:

```text
http://localhost:5000
```

For development with automatic server restart:

```bash
npx nodemon server.js
```

### Step 6: Install Frontend Dependencies

Open another terminal from the project root.

```bash
cd frontend
npm ci
```

### Step 7: Configure Frontend Environment Variables

Create a `.env` file inside the frontend directory using
`frontend/.env.example` as a reference.

```env
VITE_API_URL=http://localhost:5000/api
```

### Step 8: Start the Frontend

```bash
npm run dev
```

Open the application at:

```text
http://localhost:5173
```

### Step 9: Generate the Sample Roster

1. Open the Monthly Roster page.
2. Select December 2026.
3. Click Generate Roster.
4. Click Validate.
5. Review the detected conflicts and preference warnings.

December 2026 contains sample leave and holiday scenarios.

## REST API Endpoints

### Master Data APIs

| Method | Endpoint |
|--------|----------|
| GET / POST | /api/employees |
| GET / POST | /api/pods |
| GET / POST | /api/brands |
| GET / POST | /api/processes |
| GET / POST | /api/assignments |
| GET / POST | /api/working-rules |
| GET / POST | /api/leaves |
| GET / POST | /api/holidays |

Individual master data records can be retrieved, updated
or removed using their respective ID-based endpoints.

### Roster APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/rosters | Retrieve roster records |
| GET | /api/rosters/:id | Retrieve a specific record |
| POST | /api/rosters | Create a roster record |
| POST | /api/rosters/generate | Generate monthly roster |
| GET | /api/rosters/validate | Validate monthly roster |
| PUT | /api/rosters/:id | Modify and revalidate roster |
| POST | /api/rosters/publish | Publish valid roster |
| POST | /api/rosters/unpublish | Return roster to draft |
| GET | /api/rosters/publication-status | Check publication status |
| GET | /api/rosters/suggest-replacements | Recommend replacements |

### Example Roster Generation Request

```http
POST /api/rosters/generate
Content-Type: application/json
```

```json
{
  "month": 12,
  "year": 2026
}
```

### Example Roster Validation Request

```http
GET /api/rosters/validate?month=12&year=2026
```

## Application Modules

| Module | Functionality |
|--------|---------------|
| Dashboard | Workforce statistics and scheduling overview |
| Monthly Roster | Generate, filter, edit, validate and publish |
| Conflicts | Review conflicts and replacement suggestions |
| Employees | Manage employees and preferences |
| Pods | Manage teams and pod leads |
| Brands | Manage client brands |
| Processes | Manage operational processes |
| Assignments | Configure employee responsibilities |
| Working Rules | Configure staffing and shift requirements |
| Leaves & Comp Off | Manage employee availability |
| Public Holidays | Manage holiday calendar |

## Testing and Validation

The application has been tested using Postman,
browser-based functional testing and a dedicated
publication test script.

### Publication Tests

Run the following command from the backend directory:

```bash
node scripts/testPublication.js
```

The test script uses an isolated temporary database.

| Test | Result |
|------|--------|
| Generate monthly roster | Passed |
| Validate conflict-free roster | Passed |
| Publish valid roster | Passed |
| Verify publication status | Passed |
| Unpublish roster | Passed |
| Detect introduced staffing conflict | Passed |
| Block invalid roster publication | Passed |

**Result: All 7 publication tests passed.**

### Additional Functional Testing

- Monthly roster generation.
- Employee, pod, brand and process filtering.
- Manual roster modification.
- Cross-brand impact analysis.
- Replacement recommendations.
- Automatic regeneration after leave approval.
- Fixed and flexible weekly off configuration.
- Cross-month weekly off allocation.
- Full and filtered Excel export.
- Publication blocking for invalid rosters.

### Example Demonstration Results

December 2026 test dataset:

| Metric | Observed Result |
|--------|----------------:|
| Employees | 35 |
| Calendar Days | 31 |
| Monthly Roster Records | 1085 |
| Mandatory Conflicts | 455 |
| Shift Overlap Conflicts | 0 |
| Preference Warnings | 3287 |

These are results from a tested sample configuration.
Actual values change when assignments, availability,
working rules or preferences are modified.

The sample dataset includes staffing shortages to demonstrate
conflict detection and resolution functionality.

A separate isolated test verified successful publication
of a conflict-free roster.

## Production Build

Run the following command from the frontend directory:

```bash
npm run build
```

The production build is generated in the `frontend/dist`
directory.

## Deployment

The intended deployment architecture is:

- Frontend: Vercel.
- Backend: Render.
- Database: MongoDB Atlas.
- Source Code: GitHub.

### Backend Configuration

- Root directory: `backend`
- Build command: `npm ci`
- Start command: `node server.js`

Required environment variables:

```env
MONGO_URI=your_mongodb_connection_string
FRONTEND_URL=your_deployed_frontend_url
```

### Frontend Configuration

- Root directory: `frontend`
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

Required environment variable:

```env
VITE_API_URL=your_deployed_backend_url/api
```

The frontend deployment requires SPA routing support
for React Router.

Live deployment URLs will be added after deployment
and verification.

## Key Design Decisions

- Modular backend services separate scheduling,
  validation and impact analysis responsibilities.
- MongoDB supports flexible operational configurations.
- Mandatory constraints and employee preferences
  are evaluated separately.
- Greedy scheduling prioritizes operational coverage
  while considering employee preferences.
- Manual roster modifications are preserved during
  automatic regeneration.
- Publication requires successful mandatory validation.
- Replacement recommendations support manager decisions.
- Excel export supports operational reporting.

## Known Limitations

- The scheduling engine uses heuristic allocation and
  does not guarantee a globally optimal roster.
- Insufficient employee availability or assignments can
  make complete staffing coverage impossible.
- Cross-month fairness verification depends on available
  neighboring roster records.
- The current manager interface is an assessment prototype;
  production-grade authentication and authorization
  require further implementation.
- Concurrent roster modifications and publication require
  stronger transactional safeguards for production use.

## Future Enhancements

- Role-based authentication and authorization.
- Employee self-service portal.
- Email and in-app notifications.
- Advanced optimization algorithms.
- Google Sheets integration.
- Comprehensive automated integration testing.
- Detailed workforce analytics.

## Security and Privacy

- Database credentials are configured using environment
  variables.
- Actual `.env` files are excluded from version control.
- `.env.example` files provide configuration references.
- The demonstration uses synthetic employee data.
- Public deployment must not expose real employee data
  or unrestricted production database access.

## Developer

**Hetvi Vyas**

Developed for the DATASTRAW AI Internship Assessment.

- GitHub: https://github.com/hetvivyas23-sudo
- LinkedIn: To be added
- Live Application: To be added
- Demo Video: To be added