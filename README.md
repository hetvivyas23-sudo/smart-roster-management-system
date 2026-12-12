
# Smart Roster Management System

A full-stack workforce scheduling and roster management application developed for the DATASTRAW AI Internship Assessment.

The system automates monthly roster generation while considering employee availability, brand-specific working rules, staffing requirements, shift compatibility, employee preferences, public holidays and weekly offs.

## Live Application

- [Live Website](https://smart-roster-management-system-six.vercel.app)
- [Backend API](https://smart-roster-backend-p17c.onrender.com/api)
- [GitHub Repository](https://github.com/hetvivyas23-sudo/smart-roster-management-system)
- [Demo Video](https://drive.google.com/file/d/1E6eIeg_x3q8Xk7PcNogSiMC00V5PhcNe/view?usp=sharing)
- [LinkedIn Profile](https://www.linkedin.com/in/hetvi-vyas0807)

The backend is hosted on Render's free tier. The first request may take some time if the service is inactive.

The application supports public read-only access. Data modification operations require manager authorization. Manager access credentials can be shared privately with authorized evaluators.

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
- Support for operations running throughout the year.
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

The dashboard displays weekly off allocation statistics, missing weekly offs, fairness warnings and satisfaction percentages for evaluated employee-weeks.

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

### 13. Manager Authorization and API Protection

- Public read-only access for demonstration.
- Password-protected data modification operations.
- Backend validation of manager credentials.
- API rate limiting.
- Additional rate limiting for failed manager authorization attempts.
- Configurable CORS restrictions.
- Environment-based secret management.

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
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

## System Architecture

```mermaid
flowchart TD
    A[Manager Interface] --> B[React Frontend - Vercel]
    B --> C[Axios REST API]
    C --> D[Node.js and Express Backend - Render]

    D --> S[Manager Authorization and API Protection]

    S --> E[Roster Generation Engine]
    S --> F[Conflict Validation Engine]
    S --> G[Impact Analysis Engine]
    S --> H[Replacement Recommendation Engine]
    S --> I[Weekly Off Allocation Engine]
    S --> J[Automatic Regeneration Engine]
    S --> K[Publication Service]

    E --> L[MongoDB Atlas]
    F --> L
    G --> L
    H --> L
    I --> L
    J --> L
    K --> L
    S --> L
```

The application follows a modular client-server architecture.

The frontend provides the manager interface, while the backend handles scheduling logic, validation, authorization, database operations and roster management through REST APIs.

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

### Entity Relationships

```mermaid
erDiagram
    PODS ||--o{ EMPLOYEES : contains
    EMPLOYEES ||--o{ ASSIGNMENTS : receives
    BRANDS ||--o{ ASSIGNMENTS : includes
    PROCESSES ||--o{ ASSIGNMENTS : defines
    BRANDS ||--o{ WORKING_RULES : requires
    PROCESSES ||--o{ WORKING_RULES : follows
    EMPLOYEES ||--o{ LEAVES : requests
    EMPLOYEES ||--o{ ROSTERS : receives
```

Employees belong to pods, and each pod has a designated pod lead.

Assignments connect employees, brands and processes, allowing flexible many-to-many operational relationships.

Working rules define the staffing and scheduling requirements of individual brand-process combinations.

## Sample Dataset

The seeded demonstration dataset uses synthetic employee and operational data.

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

### Operational Pods

- Alpha
- Beta
- Gamma
- Delta
- Omega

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

This distribution approximates the assessment's 80/20 brand assignment requirement.

The dataset also includes different working schedules, public holiday policies, staffing requirements and employee availability scenarios.

## Roster Generation Approach

The scheduling engine uses a rule-based, constraint-aware greedy scheduling approach.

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

### Generation Flowchart

```mermaid
flowchart TD
    A[Select Month and Year] --> B[Load Employees and Working Rules]
    B --> C[Check Leaves and Holidays]
    C --> D[Allocate Weekly Offs]
    D --> E[Identify Staffing Requirements]
    E --> F[Find Eligible Employees]
    F --> G[Check Availability and Shift Compatibility]
    G --> H[Rank Employees by Preferences and Workload]
    H --> I[Allocate Assignments]
    I --> J[Save Draft Roster]
    J --> K[Validate Roster]
    K --> L{Mandatory Conflicts Exist?}
    L -->|Yes| M[Display Conflicts and Replacement Suggestions]
    L -->|No| N[Allow Manager to Publish]
    M --> O[Manager Reviews and Modifies Roster]
    O --> K
```

### Mandatory Constraints

- Employee availability.
- Approved leaves and compensatory offs.
- Mandatory weekly offs.
- Valid employee assignments.
- Brand-process working rules.
- Public holiday policies.
- Minimum staffing requirements.
- Shift compatibility.

When staffing requirements cannot be satisfied, the system reports conflicts rather than silently ignoring the shortage.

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
|   |-- middleware/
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
|   |-- vercel.json
|
|-- .gitignore
|-- README.md
```

## Installation and Local Setup

### Prerequisites

- Node.js 24 recommended.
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

Create a `.env` file inside the backend directory using `backend/.env.example` as a reference.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
FRONTEND_URL=http://localhost:5173
MANAGER_PASSWORD=your_secure_manager_password
```

Replace the MongoDB connection string and manager password with your own values.

Do not commit the actual `.env` file to GitHub.

### Step 4: Initialize Sample Data

Use a separate development database.

Do not run the seed scripts against an existing production database containing important data.

Run the following commands from the backend directory:

```bash
node scripts/seedData.js
node scripts/updateShifts.js
node scripts/updatePreferences.js
node scripts/updateCrossBrandAssignments.js
node scripts/updateWeeklyOffModes.js
```

These scripts initialize the demonstration dataset and configure scheduling scenarios.

### Step 5: Start the Backend

```bash
npm start
```

Alternatively:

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

Create a `.env` file inside the frontend directory using `frontend/.env.example` as a reference.

```env
VITE_API_URL=http://localhost:5000/api
```

Do not store manager passwords or database credentials in frontend environment variables.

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
4. Enter the configured manager password when requested.
5. Click Validate.
6. Review the detected conflicts and preference warnings.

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

Individual master data records can be retrieved, updated or removed using their respective ID-based endpoints.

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

### API Authorization

Read-only GET requests are publicly accessible for demonstration purposes.

Data modification requests require the following header:

```http
X-Manager-Password: your_manager_password
```

The manager password is validated by the backend.

### Example Roster Generation Request

```http
POST /api/rosters/generate
Content-Type: application/json
X-Manager-Password: your_manager_password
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
| Dashboard | View workforce and scheduling statistics |
| Monthly Roster | Generate, filter, edit, validate and publish rosters |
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

The application has been tested using Postman, browser-based functional testing and a dedicated publication test script.

The deployed application was also tested on another device.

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
- Deployed frontend and backend connectivity.
- Cross-device application access.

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

These are results from a previously tested sample configuration.

Actual values change when assignments, availability, working rules or preferences are modified.

The sample dataset includes staffing shortages to demonstrate conflict detection and resolution functionality.

A separate isolated test verified successful publication of a conflict-free roster.

### Example Cross-Brand Impact Scenario

An employee assigned to multiple brands was changed from Working to Comp Off.

The following staffing impact was observed during testing:

| Brand | Process | Required | Before | After |
|-------|---------|---------:|-------:|------:|
| MegaMart | Customer Support | 2 | 2 | 1 |
| GlowCare | Customer Support | 1 | 1 | 0 |

This demonstrates how a single employee availability change can affect multiple brands.

The system reports insufficient staffing for MegaMart and missing coverage for GlowCare.

Replacement recommendations help the manager identify eligible alternatives where available.

## Production Build

Run the following command from the frontend directory:

```bash
npm run build
```

The production build is generated in the `frontend/dist` directory.

## Deployment

The application is deployed using:

- Frontend: Vercel.
- Backend: Render.
- Database: MongoDB Atlas.
- Source Code: GitHub.

### Backend Configuration

- Platform: Render.
- Root directory: `backend`
- Build command: `npm ci`
- Start command: `npm start`

Required environment variables:

```env
MONGO_URI=your_mongodb_connection_string
FRONTEND_URL=https://smart-roster-management-system-six.vercel.app
MANAGER_PASSWORD=your_secure_manager_password
```

Render provides the production port through its environment.

MongoDB Atlas network access must be configured to allow connections from the deployed backend.

Backend URL:

https://smart-roster-backend-p17c.onrender.com

### Frontend Configuration

- Platform: Vercel.
- Root directory: `frontend`
- Framework: Vite.
- Build command: `npm run build`
- Output directory: `dist`

Required environment variable:

```env
VITE_API_URL=https://smart-roster-backend-p17c.onrender.com/api
```

The `vercel.json` configuration supports SPA routing for React Router.

Frontend URL:

https://smart-roster-management-system-six.vercel.app

## Key Design Decisions

- Modular backend services separate scheduling, validation and impact analysis responsibilities.
- MongoDB supports flexible operational configurations.
- Mandatory constraints and employee preferences are evaluated separately.
- Greedy scheduling prioritizes operational coverage while considering employee preferences.
- Manual roster modifications are preserved during automatic regeneration.
- Publication requires successful mandatory validation.
- Replacement recommendations support manager decisions.
- Excel export supports operational reporting.
- Manager authorization protects data modification operations.

## Assessment Questions - Tell Us How You Think

### 1. How did you model employees, brands, processes, pods, and their relationships?

I created separate MongoDB collections for employees, pods, brands, processes and assignments.

Each employee belongs to a pod, and every pod has a designated pod lead.

The Assignment collection connects an employee with a particular brand and process.

I selected this approach because an employee can handle multiple processes and brands, and a brand can also have multiple employees.

Working rules are stored separately for each brand-process combination, making operational requirements configurable without changing the scheduling code.

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?

The system generates a monthly roster using a rule-based greedy scheduling algorithm.

It first retrieves employee assignments, availability, approved leaves, weekly offs, holidays and working rules.

It then identifies daily staffing requirements and prioritizes brand-process combinations with limited employee availability.

Eligible employees are selected based on availability, shift compatibility, preferences and existing workload.

After generation, a separate validation service checks the roster against mandatory constraints and employee preferences.

A roster can only be published when no mandatory conflicts remain.

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?

I used the same assignment structure for both types of brands instead of creating separate scheduling systems.

For single-resource brands, one employee is assigned to all required processes.

For multi-resource brands, different employees can be assigned to individual or overlapping processes.

The scheduling engine checks eligible employees separately for each brand-process combination and applies its minimum staffing requirement.

This approach makes the system flexible when a brand changes from a single-resource model to a multi-resource model.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?

The system checks employee availability before assigning work.

If the employee is unavailable due to approved leave, comp off or a mandatory weekly off, the system does not automatically assign that employee.

It checks whether another eligible employee is available.

If no suitable replacement exists, the system reports missing coverage for the affected processes.

When availability changes after roster generation, the impact analysis identifies the affected brands and processes.

The manager can then review replacement suggestions or make suitable operational decisions.

### 5. How does your system handle conflicting requirements or insufficient staffing?

The system separates mandatory constraints from employee preferences.

Mandatory requirements, such as employee availability, minimum staffing and shift compatibility, receive higher priority.

If the available workforce cannot satisfy all requirements, the system reports the conflict instead of creating an invalid assignment.

The Conflicts module displays missing coverage, insufficient staffing and other scheduling violations.

The replacement recommendation feature suggests eligible employees wherever possible.

Unresolved mandatory conflicts prevent roster publication.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?

I automated:

- Monthly roster generation.
- Fixed and flexible weekly off allocation.
- Conflict detection.
- Employee preference evaluation.
- Replacement recommendations.
- Cross-brand impact analysis.
- Draft roster regeneration after approved availability changes.
- Excel export.

I kept the following under manager control:

- Employee and brand assignments.
- Working rule configuration.
- Leave approval.
- Manual roster modifications.
- Replacement selection.
- Final roster publication.

I chose this approach because scheduling can be automated, but some operational decisions require human judgment.

The system supports managers rather than making every decision independently.

### 7. If the company doubled its team and brand count, what would you change about your solution?

The existing database structure supports adding more employees, brands, processes and assignments.

However, with a larger workforce, I would improve scheduling performance by:

- Adding and reviewing database indexes.
- Optimizing repeated database queries.
- Using bulk database operations.
- Processing independent scheduling tasks in batches where appropriate.
- Moving long-running roster generation into background jobs.
- Improving server-side pagination and caching.
- Introducing stronger concurrency controls.
- Evaluating more advanced scheduling optimization algorithms.

I would also perform load testing before deploying the system for a larger organization.

### 8. If you had one additional week to work on this, what would you improve first?

My first priority would be improving the scheduling engine to reduce avoidable staffing conflicts while maintaining fair employee schedules.

The current greedy approach provides a practical solution, but it does not guarantee the best possible allocation.

I would explore backtracking or constraint optimization techniques and compare their results against the current algorithm.

I would also add more automated tests for complex scheduling scenarios, improve role-based authentication and introduce notifications for important roster changes.

These improvements would make the application more reliable and suitable for real operational use.

## Known Limitations

- The scheduling engine uses heuristic allocation and does not guarantee a globally optimal roster.
- Insufficient employee availability or assignments can make complete staffing coverage impossible.
- Cross-month fairness verification depends on available neighboring roster records.
- Impact analysis provides staffing coverage comparisons; full roster validation remains necessary.
- Manager authorization uses a shared password suitable for an assessment prototype.
- Production-grade authentication and role-based authorization require further implementation.
- Public read-only access is intended only for non-sensitive demonstration data.
- API rate limiting uses in-memory storage and can reset when the backend restarts.
- Concurrent roster modifications and publication require stronger transactional safeguards.
- Render free-tier hosting may introduce cold-start delays.

## Future Enhancements

- Role-based authentication and authorization.
- Employee self-service portal.
- Email and in-app notifications.
- Advanced scheduling optimization algorithms.
- Google Sheets integration.
- Comprehensive automated integration testing.
- Detailed workforce analytics.
- Background roster generation.
- Audit logs for manager modifications.
- Improved concurrent modification handling.

## Security and Privacy

- Database credentials are configured using environment variables.
- Manager passwords are stored in backend environment variables.
- Actual `.env` files are excluded from version control.
- `.env.example` files provide configuration references.
- Data modification requests require manager authorization.
- Manager credentials are validated on the backend.
- API rate limiting helps reduce excessive requests.
- CORS restricts permitted browser origins.
- Database network access is configured through MongoDB Atlas.
- The seeded demonstration dataset uses synthetic employee data.
- Real employee information must not be added to the public demonstration.
- Production credentials must never be included in source code, documentation or demo videos.

## Development Approach

My approach was to first understand the employee, brand and process relationships and then design a flexible database structure around them.

I developed separate services for roster generation, conflict validation, replacement recommendations and impact analysis.

Instead of forcing a roster to appear conflict-free, I focused on making staffing problems visible and providing managers with the information needed to resolve them.

During development, I tested individual APIs, frontend functionality, scheduling scenarios and the deployed application.

This project helped me understand full-stack development, database relationships, scheduling constraints, API integration and application deployment.

## Developer

**Hetvi Vyas**

Developed for the DATASTRAW AI Internship Assessment.

- [GitHub Profile](https://github.com/hetvivyas23-sudo)
- [LinkedIn Profile](https://www.linkedin.com/in/hetvi-vyas0807)
- [Project Repository](https://github.com/hetvivyas23-sudo/smart-roster-management-system)
- [Live Application](https://smart-roster-management-system-six.vercel.app)
- [Demo Video](https://drive.google.com/file/d/1E6eIeg_x3q8Xk7PcNogSiMC00V5PhcNe/view?usp=sharing)
