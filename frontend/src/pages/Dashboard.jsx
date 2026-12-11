import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Users,
  Network,
  BriefcaseBusiness,
  Workflow,
  CalendarDays,
  AlertTriangle,
  Bell,
  CalendarCheck,
  RefreshCw,
  ArrowRight
} from "lucide-react";

import {
  employeeService,
  podService,
  brandService,
  processService
} from "../services/masterDataService";

import {
  getPublicationStatus,
  validateRoster
} from "../services/rosterService";

function Dashboard() {

  const today = new Date();

  const [month, setMonth] = useState(
    today.getMonth() + 1
  );

  const [year, setYear] = useState(
    today.getFullYear()
  );

  const [stats, setStats] = useState({
    employees: 0,
    pods: 0,
    brands: 0,
    processes: 0,
    rosterRecords: 0,
    conflicts: null,
    preferenceWarnings: null,
    publicationStatus: "Not Generated"
  });

  const [conflictSummary, setConflictSummary] =
    useState({});

  // Weekly off fairness data

  const [weeklyOffFairness, setWeeklyOffFairness] =
    useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const months = [
    "January", "February", "March",
    "April", "May", "June",
    "July", "August", "September",
    "October", "November", "December"
  ];

  // Load dashboard data

  const loadDashboard = async () => {

    try {

      setLoading(true);
      setError("");
      setWeeklyOffFairness(null);

      const [
        employees,
        pods,
        brands,
        processes,
        publication
      ] = await Promise.all([
        employeeService.getAll(),
        podService.getAll(),
        brandService.getAll(),
        processService.getAll(),
        getPublicationStatus(month, year)
      ]);

      const totalRosterRecords =
        publication.totalRosterRecords || 0;

      let validation = null;

      if (totalRosterRecords > 0) {

        validation = await validateRoster(
          month,
          year
        );
      }

      setStats({

        employees: employees.filter(
          item => item.isActive !== false
        ).length,

        pods: pods.filter(
          item => item.isActive !== false
        ).length,

        brands: brands.filter(
          item => item.isActive !== false
        ).length,

        processes: processes.filter(
          item => item.isActive !== false
        ).length,

        rosterRecords: totalRosterRecords,

        conflicts:
          validation?.totalConflicts ?? null,

        preferenceWarnings:
          validation?.totalPreferenceWarnings ?? null,

        publicationStatus:
          publication.publicationStatus ||
          "Not Generated"
      });

      setConflictSummary(
        validation?.conflictSummary || {}
      );

      // Retrieve fairness data from backend

      setWeeklyOffFairness(
        validation?.weeklyOffFairness || null
      );

    } catch (err) {

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load dashboard data."
      );

    } finally {

      setLoading(false);
    }
  };

  useEffect(() => {

    loadDashboard();

  }, [month, year]);

  // Existing dashboard statistic cards

  const statCards = [
    {
      title: "Active Employees",
      value: stats.employees,
      icon: Users,
      color: "#2563eb",
      background: "#dbeafe",
      path: "/employees"
    },
    {
      title: "Total Pods",
      value: stats.pods,
      icon: Network,
      color: "#7c3aed",
      background: "#ede9fe",
      path: "/pods"
    },
    {
      title: "Active Brands",
      value: stats.brands,
      icon: BriefcaseBusiness,
      color: "#0891b2",
      background: "#cffafe",
      path: "/brands"
    },
    {
      title: "Total Processes",
      value: stats.processes,
      icon: Workflow,
      color: "#059669",
      background: "#d1fae5",
      path: "/processes"
    },
    {
      title: "Roster Records",
      value: stats.rosterRecords,
      icon: CalendarDays,
      color: "#2563eb",
      background: "#dbeafe",
      path: "/roster"
    },
    {
      title: "Mandatory Conflicts",
      value: stats.conflicts ?? "—",
      icon: AlertTriangle,
      color: "#dc2626",
      background: "#fee2e2",
      path: "/conflicts"
    },
    {
      title: "Preference Warnings",
      value: stats.preferenceWarnings ?? "—",
      icon: Bell,
      color: "#d97706",
      background: "#fef3c7",
      path: "/conflicts"
    },
    {
      title: "Publication Status",
      value: stats.publicationStatus,
      icon: CalendarCheck,
      color: "#059669",
      background: "#d1fae5",
      path: "/roster"
    }
  ];

  // Weekly off fairness statistic cards

  const fairnessCards = weeklyOffFairness
    ? [
        {
          title: "Fixed Employees",
          value: weeklyOffFairness.fixedEmployees,
          color: "#2563eb",
          background: "#eff6ff"
        },
        {
          title: "Flexible Employees",
          value: weeklyOffFairness.flexibleEmployees,
          color: "#059669",
          background: "#ecfdf5"
        },
        {
          title: "Monthly Flexible Weekly Offs",
          value:
            weeklyOffFairness.totalFlexibleWeeklyOffs,
          color: "#7c3aed",
          background: "#f5f3ff"
        },
        {
          title: "Cross-Month Weekly Offs",
          value:
            weeklyOffFairness.totalAdjacentWeeklyOffs,
          color: "#0891b2",
          background: "#ecfeff"
        },
        {
          title: "Missing Weekly Offs",
          value:
            weeklyOffFairness.totalEmployeeWeeksWithoutOff,
          color: "#dc2626",
          background: "#fef2f2"
        },
        {
          title: "Fairness Warnings",
          value:
            weeklyOffFairness.totalFairnessWarnings,
          color: "#d97706",
          background: "#fffbeb"
        }
      ]
    : [];

  const satisfaction =
    weeklyOffFairness?.weeklyOffSatisfactionPercentage
      ?? null;

  const satisfactionColor =
    satisfaction === null
      ? "#64748b"
      : satisfaction === 100
        ? "#16a34a"
        : satisfaction >= 80
          ? "#d97706"
          : "#dc2626";

  return (

    <div className="dashboard">

      {/* Dashboard heading */}

      <div className="dashboard-heading">

        <div>

          <h2>Welcome, Manager!</h2>

          <p>
            Monitor workforce schedules, staffing
            coverage and roster conflicts.
          </p>

        </div>

        <div className="dashboard-filters">

          <select
            className="form-control"
            value={month}
            onChange={e =>
              setMonth(Number(e.target.value))
            }
          >
            {months.map((name, index) => (
              <option
                key={name}
                value={index + 1}
              >
                {name}
              </option>
            ))}
          </select>

          <select
            className="form-control"
            value={year}
            onChange={e =>
              setYear(Number(e.target.value))
            }
          >
            {Array.from(
              { length: 11 },
              (_, i) => today.getFullYear() - 5 + i
            ).map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <button
            className="btn btn-secondary"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

      </div>

      {/* Error message */}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {loading ? (

        <div className="loading-state">
          Loading dashboard data...
        </div>

      ) : !error && (

        <>

          {/* Existing statistic cards */}

          <div className="dashboard-grid">

            {statCards.map(item => {

              const Icon = item.icon;

              return (

                <div
                  className="card stat-card"
                  key={item.title}
                >

                  <div className="stat-card-top">

                    <div
                      className="stat-icon"
                      style={{
                        color: item.color,
                        background: item.background
                      }}
                    >
                      <Icon size={24} />
                    </div>

                    <Link
                      to={item.path}
                      className="stat-link"
                      aria-label={`View ${item.title}`}
                    >
                      <ArrowRight size={18} />
                    </Link>

                  </div>

                  <p className="stat-label">
                    {item.title}
                  </p>

                  <h2 className="stat-value">
                    {typeof item.value === "number"
                      ? item.value.toLocaleString()
                      : item.value}
                  </h2>

                </div>
              );
            })}

          </div>

          {/* Existing monthly overview */}

          <div className="dashboard-bottom">

            <div className="card">

              <h3 className="card-title">
                Monthly Roster Overview
              </h3>

              <p className="overview-month">
                {months[month - 1]} {year}
              </p>

              <div className="overview-row">
                <span>Total Roster Records</span>
                <strong>{stats.rosterRecords}</strong>
              </div>

              <div className="overview-row">
                <span>Mandatory Conflicts</span>

                <strong className="text-danger">
                  {stats.conflicts ?? "—"}
                </strong>
              </div>

              <div className="overview-row">
                <span>Preference Warnings</span>

                <strong className="text-warning">
                  {stats.preferenceWarnings ?? "—"}
                </strong>
              </div>

              <div className="overview-row">

                <span>Publication Status</span>

                <span
                  className={`status-badge ${
                    stats.publicationStatus === "Published"
                      ? "status-success"
                      : "status-warning"
                  }`}
                >
                  {stats.publicationStatus}
                </span>

              </div>

              <Link
                to="/roster"
                className="btn btn-primary"
              >
                <CalendarDays size={17} />
                Manage Monthly Roster
              </Link>

            </div>

            {/* Existing conflict summary */}

            <div className="card">

              <h3 className="card-title">
                Conflict Summary
              </h3>

              {stats.rosterRecords === 0 ? (

                <div className="empty-state">
                  No roster generated for this month.
                </div>

              ) : Object.keys(conflictSummary).length === 0 ? (

                <div className="empty-state">
                  No mandatory conflicts detected.
                </div>

              ) : (

                Object.entries(conflictSummary).map(
                  ([type, count]) => (

                    <div
                      className="overview-row"
                      key={type}
                    >

                      <span>
                        {type.replace(/_/g, " ")}
                      </span>

                      <span className="status-badge status-danger">
                        {count}
                      </span>

                    </div>
                  )
                )
              )}

              <Link
                to="/conflicts"
                className="btn btn-secondary"
              >
                <AlertTriangle size={17} />
                View All Conflicts
              </Link>

            </div>

          </div>

          {/* NEW: Weekly Off Fairness */}

          <div
            className="card"
            style={{ marginTop: "24px" }}
          >

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                marginBottom: "8px"
              }}
            >

              <div
                className="stat-icon"
                style={{
                  background: "#dcfce7",
                  color: "#16a34a"
                }}
              >
                <CalendarCheck size={24} />
              </div>

              <div>

                <h3
                  className="card-title"
                  style={{ margin: 0 }}
                >
                  Weekly Off Fairness
                </h3>

                <p
                  style={{
                    color: "#64748b",
                    fontSize: "13px",
                    marginTop: "5px"
                  }}
                >
                  Fair weekly off allocation and
                  cross-month scheduling analysis
                </p>

              </div>

            </div>

            <p className="overview-month">
              {months[month - 1]} {year}
            </p>

            {!weeklyOffFairness?.enabled ? (

              <div className="empty-state">

                {stats.rosterRecords === 0
                  ? "Generate the monthly roster to view weekly off fairness."
                  : "Weekly off fairness data is unavailable."}

              </div>

            ) : (

              <>

                {/* Fairness statistic cards */}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "16px",
                    marginTop: "20px",
                    marginBottom: "24px"
                  }}
                >

                  {fairnessCards.map(item => (

                    <div
                      key={item.title}
                      style={{
                        padding: "18px",
                        background: item.background,
                        borderRadius: "10px"
                      }}
                    >

                      <p
                        style={{
                          color: "#475569",
                          fontSize: "13px",
                          fontWeight: 500,
                          marginBottom: "10px"
                        }}
                      >
                        {item.title}
                      </p>

                      <h2
                        style={{
                          color: item.color,
                          fontSize: "28px",
                          margin: 0
                        }}
                      >
                        {item.value ?? "—"}
                      </h2>

                    </div>

                  ))}

                </div>

                {/* Weekly off satisfaction */}

                <div
                  style={{
                    padding: "20px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    marginBottom: "24px"
                  }}
                >

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "14px"
                    }}
                  >

                    <strong>
                      Weekly Off Satisfaction
                    </strong>

                    <strong
                      style={{
                        fontSize: "24px",
                        color: satisfactionColor
                      }}
                    >
                      {satisfaction === null
                        ? "N/A"
                        : `${satisfaction}%`}
                    </strong>

                  </div>

                  <div
                    role="progressbar"
                    aria-label="Weekly off satisfaction"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={
                      satisfaction === null
                        ? undefined
                        : satisfaction
                    }
                    style={{
                      height: "12px",
                      background: "#e2e8f0",
                      borderRadius: "20px",
                      overflow: "hidden"
                    }}
                  >

                    <div
                      style={{
                        height: "100%",
                        width: `${
                          Math.min(
                            100,
                            Math.max(0, satisfaction ?? 0)
                          )
                        }%`,
                        background: satisfactionColor,
                        borderRadius: "20px",
                        transition: "width 0.4s ease"
                      }}
                    />

                  </div>

                  <p
                    style={{
                      color: "#64748b",
                      fontSize: "13px",
                      marginTop: "12px"
                    }}
                  >

                    {weeklyOffFairness.totalEmployeeWeeksWithOff ?? 0}
                    {" out of "}
                    {weeklyOffFairness.totalEmployeeWeeksChecked ?? 0}
                    {" employee-weeks have an allocated weekly off."}

                  </p>

                  <p
                    style={{
                      color: "#64748b",
                      fontSize: "12px",
                      marginTop: "6px"
                    }}
                  >
                    Satisfaction percentage excludes
                    unresolved employee-weeks.
                  </p>

                </div>

                {/* Calendar week verification */}

                <h3
                  className="card-title"
                  style={{ marginBottom: "12px" }}
                >
                  Calendar Week Verification
                </h3>

                <div className="overview-row">

                  <span>Total Calendar Weeks</span>

                  <strong>
                    {weeklyOffFairness.totalCalendarWeeks ?? "—"}
                  </strong>

                </div>

                <div className="overview-row">

                  <span>Complete Calendar Weeks</span>

                  <span className="status-badge status-success">
                    {weeklyOffFairness.completeCalendarWeeks ?? "—"}
                  </span>

                </div>

                <div className="overview-row">

                  <span>Incomplete Calendar Weeks</span>

                  <span className={`status-badge ${
                    weeklyOffFairness.incompleteCalendarWeeks > 0
                      ? "status-warning"
                      : "status-success"
                  }`}>
                    {weeklyOffFairness.incompleteCalendarWeeks ?? "—"}
                  </span>

                </div>

                <div className="overview-row">

                  <span>Adjacent Roster Records Checked</span>

                  <strong>
                    {weeklyOffFairness.adjacentRecordsChecked ?? "—"}
                  </strong>

                </div>

                <div className="overview-row">

                  <span>Average Flexible Weekly Offs</span>

                  <strong>
                    {weeklyOffFairness.averageFlexibleWeeklyOffs ?? "—"}
                  </strong>

                </div>

                {/* Incomplete week notice */}

                {weeklyOffFairness.totalIncompleteEmployeeWeeks > 0 && (

                  <div
                    style={{
                      background: "#fffbeb",
                      color: "#92400e",
                      border: "1px solid #fde68a",
                      padding: "14px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      marginTop: "16px"
                    }}
                  >
                    Some employee-weeks are incomplete.
                    Generate adjacent monthly rosters
                    to fully verify cross-month weekly offs.
                  </div>

                )}

                {/* Employee-wise allocation */}

                <h3
                  className="card-title"
                  style={{
                    marginTop: "26px",
                    marginBottom: "16px"
                  }}
                >
                  Employee-wise Weekly Off Allocation
                </h3>

                {(weeklyOffFairness.employeeWeeklyOffSummary || [])
                  .length === 0 ? (

                  <div className="empty-state">
                    No flexible employees configured.
                  </div>

                ) : (

                  <div
                    style={{
                      overflowX: "auto",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px"
                    }}
                  >

                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        textAlign: "left",
                        fontSize: "13px"
                      }}
                    >

                      <thead
                        style={{
                          background: "#f8fafc",
                          color: "#475569"
                        }}
                      >

                        <tr>

                          {[
                            "Employee ID",
                            "Employee Name",
                            "Monthly Offs",
                            "Adjacent Offs",
                            "Weeks With Off",
                            "Missing Weeks",
                            "Incomplete Weeks",
                            "Result"
                          ].map(heading => (

                            <th
                              key={heading}
                              style={{
                                padding: "14px",
                                whiteSpace: "nowrap",
                                borderBottom:
                                  "1px solid #e2e8f0"
                              }}
                            >
                              {heading}
                            </th>

                          ))}

                        </tr>

                      </thead>

                      <tbody>

                        {weeklyOffFairness.employeeWeeklyOffSummary
                          .map(employee => {

                            const hasMultipleOffs =
                              (employee.weeklyDetails || [])
                                .some(week =>
                                  week.allocatedOffs > 1
                                );

                            const hasMissing =
                              employee.weeksWithoutOff > 0;

                            const isIncomplete =
                              employee.incompleteWeeks > 0;

                            const result =
                              hasMissing
                                ? "Missing Off"
                                : hasMultipleOffs
                                  ? "Multiple Offs"
                                  : isIncomplete
                                    ? "Partial Verification"
                                    : "Satisfied";

                            const resultClass =
                              hasMissing
                                ? "status-danger"
                                : hasMultipleOffs || isIncomplete
                                  ? "status-warning"
                                  : "status-success";

                            const cellStyle = {
                              padding: "14px",
                              borderBottom:
                                "1px solid #e2e8f0",
                              whiteSpace: "nowrap"
                            };

                            return (

                              <tr key={employee.employeeId}>

                                <td style={cellStyle}>
                                  {employee.employeeId}
                                </td>

                                <td style={cellStyle}>
                                  {employee.employee}
                                </td>

                                <td style={cellStyle}>
                                  {employee.totalAllocatedOffs ?? 0}
                                </td>

                                <td style={cellStyle}>
                                  {employee.adjacentOffDates?.length ?? 0}
                                </td>

                                <td style={cellStyle}>
                                  {employee.weeksWithOff ?? 0}
                                </td>

                                <td style={cellStyle}>
                                  {employee.weeksWithoutOff ?? 0}
                                </td>

                                <td style={cellStyle}>
                                  {employee.incompleteWeeks ?? 0}
                                </td>

                                <td style={cellStyle}>

                                  <span
                                    className={`status-badge ${resultClass}`}
                                  >
                                    {result}
                                  </span>

                                </td>

                              </tr>

                            );
                          })}

                      </tbody>

                    </table>

                  </div>

                )}

                {/* Publication notice */}

                {stats.conflicts > 0 && (

                  <div
                    style={{
                      marginTop: "20px",
                      padding: "14px",
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      borderRadius: "8px",
                      color: "#991b1b",
                      fontSize: "13px"
                    }}
                  >
                    Weekly off satisfaction does not
                    guarantee complete staffing coverage.
                    Resolve mandatory roster conflicts
                    before publication.
                  </div>

                )}

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginTop: "20px"
                  }}
                >

                  <Link
                    to="/employees"
                    className="btn btn-secondary"
                  >
                    <Users size={17} />
                    Manage Weekly Off Modes
                  </Link>

                  <Link
                    to="/roster"
                    className="btn btn-primary"
                  >
                    <CalendarDays size={17} />
                    View Monthly Roster
                  </Link>

                </div>

              </>

            )}

          </div>

        </>

      )}

    </div>
  );
}

export default Dashboard;