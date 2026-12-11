
import { useState, useEffect } from "react";

import {
  AlertTriangle,
  ShieldCheck,
  Users,
  CalendarDays,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import { validateRoster } from "../services/rosterService";

import ReplacementModal from "../components/ReplacementModal";

const months = [
  "January", "February", "March",
  "April", "May", "June",
  "July", "August", "September",
  "October", "November", "December"
];

const PAGE_SIZE = 20;

function Conflicts() {
  const today = new Date();

  const [month, setMonth] = useState(
    today.getMonth() + 1
  );

  const [year, setYear] = useState(
    today.getFullYear()
  );

  const [validation, setValidation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("mandatory");
  const [typeFilter, setTypeFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedConflict, setSelectedConflict] =
    useState(null);

  const [notice, setNotice] = useState("");

  // Load monthly conflicts

  const loadConflicts = async () => {
    try {
      setLoading(true);
      setError("");
      setValidation(null);

      const result = await validateRoster(month, year);

      setValidation(result);
      setPage(1);

      return true;

    } catch (err) {

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load roster conflicts."
      );

      return false;

    } finally {
      setLoading(false);
    }
  };

  // Refresh after applying replacement

  const handleReplacementSaved = async result => {
    setSelectedConflict(null);

    setNotice(
      "Replacement saved. Refreshing monthly validation..."
    );

    const refreshed = await loadConflicts();

    setNotice(
      refreshed
        ? "Replacement saved. Monthly validation refreshed successfully."
        : "Replacement saved, but validation could not be refreshed. Click Revalidate Roster."
    );
  };

  useEffect(() => {
    setNotice("");
    loadConflicts();
  }, [month, year]);

  useEffect(() => {
    setPage(1);
  }, [
    activeTab,
    typeFilter,
    severityFilter,
    search
  ]);

  // Formatting helpers

  const formatText = value =>
    String(value || "—").replace(/_/g, " ");

  const displayValue = value => {
    if (!value) return "—";

    if (typeof value === "object") {
      return (
        value.name ||
        value.brandName ||
        value.processName ||
        value.employeeId ||
        "—"
      );
    }

    return String(value);
  };

  const formatDate = value => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC"
    });
  };

  const getSeverityClass = severity => {
    switch (String(severity).toLowerCase()) {

      case "high":
        return "status-danger";

      case "medium":
        return "status-warning";

      case "low":
        return "status-info";

      default:
        return "status-neutral";
    }
  };

  // Conflict and preference records

  const mandatoryConflicts =
    validation?.conflicts || [];

  const preferenceWarnings =
    validation?.preferenceWarnings || [];

  const currentRecords =
    activeTab === "mandatory"
      ? mandatoryConflicts
      : preferenceWarnings;

  const availableTypes = [
    ...new Set(
      currentRecords
        .map(item => item.type)
        .filter(Boolean)
    )
  ];

  // Filters

  const filteredRecords = currentRecords.filter(item => {

    const matchesType =
      !typeFilter ||
      item.type === typeFilter;

    const matchesSeverity =
      !severityFilter ||
      String(item.severity).toLowerCase() ===
        severityFilter;

    const matchesSearch =
      !search ||
      JSON.stringify(item)
        .toLowerCase()
        .includes(search.toLowerCase().trim());

    return (
      matchesType &&
      matchesSeverity &&
      matchesSearch
    );
  });

  // Pagination

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRecords.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const startIndex =
    (currentPage - 1) * PAGE_SIZE;

  const visibleRecords = filteredRecords.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const changeTab = tab => {
    setActiveTab(tab);
    setTypeFilter("");
    setSeverityFilter("");
    setSearch("");
    setPage(1);
  };

  const clearFilters = () => {
    setTypeFilter("");
    setSeverityFilter("");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="conflicts-page">

      {/* Page Heading */}

      <div className="dashboard-heading">

        <div>

          <h2>Conflict Management</h2>

          <p>
            Identify staffing shortages, scheduling
            conflicts and employee preference warnings.
          </p>

        </div>

        {validation && (

          <span
            className={`status-badge ${
              validation.isValid
                ? "status-success"
                : "status-danger"
            }`}
          >

            {validation.isValid
              ? "Valid Roster"
              : "Conflicts Detected"}

          </span>

        )}

      </div>

      {/* Month Selection */}

      <div className="card roster-toolbar">

        <div className="roster-period">

          <CalendarDays size={22} />

          <select
            className="form-control"
            value={month}
            disabled={loading}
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
            disabled={loading}
            onChange={e =>
              setYear(Number(e.target.value))
            }
          >

            {Array.from(
              { length: 11 },
              (_, i) => today.getFullYear() - 5 + i
            ).map(item => (

              <option
                key={item}
                value={item}
              >
                {item}
              </option>

            ))}

          </select>

        </div>

        <button
          className="btn btn-primary"
          onClick={() => {
            setNotice("");
            loadConflicts();
          }}
          disabled={loading}
        >

          <RefreshCw size={17} />

          {loading
            ? "Validating..."
            : "Revalidate Roster"}

        </button>

      </div>

      {/* Error and Success Messages */}

      {error && (

        <div className="error-message">
          {error}
        </div>

      )}

      {notice && (

        <div className="replacement-notice">
          {notice}
        </div>

      )}

      {/* Summary Cards */}

      <div className="conflict-summary-grid">

        <div className="card conflict-summary-card">

          <AlertTriangle
            size={24}
            color="#dc2626"
          />

          <p>Mandatory Conflicts</p>

          <h2 className="text-danger">
            {validation?.totalConflicts ?? "—"}
          </h2>

        </div>

        <div className="card conflict-summary-card">

          <Users
            size={24}
            color="#dc2626"
          />

          <p>High Severity Conflicts</p>

          <h2 className="text-danger">
            {validation?.highSeverityConflicts ?? "—"}
          </h2>

        </div>

        <div className="card conflict-summary-card">

          <ShieldCheck
            size={24}
            color="#2563eb"
          />

          <p>Shift Overlaps</p>

          <h2>
            {validation?.shiftOverlapConflicts ?? "—"}
          </h2>

        </div>

        <div className="card conflict-summary-card">

          <AlertTriangle
            size={24}
            color="#d97706"
          />

          <p>Preference Warnings</p>

          <h2 className="text-warning">
            {validation?.totalPreferenceWarnings ?? "—"}
          </h2>

        </div>

      </div>

      {/* Conflict Breakdown */}

      {validation && (

        <div className="card">

          <h3 className="card-title">
            Mandatory Conflict Breakdown
          </h3>

          <div className="conflict-breakdown-grid">

            {Object.entries(
              validation.conflictSummary || {}
            ).map(([type, count]) => (

              <div
                className="conflict-breakdown-item"
                key={type}
              >

                <span>
                  {formatText(type)}
                </span>

                <strong>
                  {count}
                </strong>

              </div>

            ))}

            {mandatoryConflicts.length === 0 && (

              <div className="empty-state">
                No mandatory conflicts detected.
              </div>

            )}

          </div>

        </div>

      )}

      {/* Conflict Details */}

      <div className="card">

        <h3 className="card-title">
          Conflict Details
        </h3>

        {/* Tabs */}

        <div className="conflict-tabs">

          <button
            className={`conflict-tab ${
              activeTab === "mandatory"
                ? "active"
                : ""
            }`}
            onClick={() => changeTab("mandatory")}
          >

            <AlertTriangle size={17} />

            Mandatory Conflicts

            <span>
              {mandatoryConflicts.length}
            </span>

          </button>

          <button
            className={`conflict-tab ${
              activeTab === "preference"
                ? "active"
                : ""
            }`}
            onClick={() => changeTab("preference")}
          >

            <Users size={17} />

            Preference Warnings

            <span>
              {preferenceWarnings.length}
            </span>

          </button>

        </div>

        {/* Description */}

        <div className="conflict-description">

          {activeTab === "mandatory"

            ? "Mandatory conflicts must be resolved before publishing the monthly roster."

            : "Preference warnings indicate employee preferences that could not be satisfied. They do not independently prevent publication."}

        </div>

        {/* Filters */}

        <div className="conflict-filter-grid">

          <div className="form-group">

            <label>Search</label>

            <div className="conflict-search">

              <Search size={18} />

              <input
                className="form-control"
                placeholder="Search employee, brand, process..."
                value={search}
                onChange={e =>
                  setSearch(e.target.value)
                }
              />

            </div>

          </div>

          <div className="form-group">

            <label>Conflict Type</label>

            <select
              className="form-control"
              value={typeFilter}
              onChange={e =>
                setTypeFilter(e.target.value)
              }
            >

              <option value="">
                All Types
              </option>

              {availableTypes.map(type => (

                <option
                  key={type}
                  value={type}
                >
                  {formatText(type)}
                </option>

              ))}

            </select>

          </div>

          <div className="form-group">

            <label>Severity</label>

            <select
              className="form-control"
              value={severityFilter}
              onChange={e =>
                setSeverityFilter(e.target.value)
              }
            >

              <option value="">
                All Severities
              </option>

              <option value="high">
                High
              </option>

              <option value="medium">
                Medium
              </option>

              <option value="low">
                Low
              </option>

            </select>

          </div>

          <div className="form-group">

            <label>Filter Actions</label>

            <button
              className="btn btn-secondary"
              onClick={clearFilters}
            >
              Clear Filters
            </button>

          </div>

        </div>

        {/* Conflict Table */}

        {loading ? (

          <div className="loading-state">
            Analysing monthly roster...
          </div>

        ) : error ? (

          <div className="empty-state">
            Validation results are unavailable.
          </div>

        ) : filteredRecords.length === 0 ? (

          <div className="empty-state">
            No matching conflicts or warnings found.
          </div>

        ) : (

          <>

            <div className="table-container">

              <table className="data-table conflict-table">

                <thead>

                  <tr>

                    <th>Date</th>

                    <th>Conflict Type</th>

                    <th>Employee</th>

                    <th>Brand</th>

                    <th>Process</th>

                    <th>Severity</th>

                    <th>Description</th>

                    <th>Action</th>

                  </tr>

                </thead>

                <tbody>

                  {visibleRecords.map((item, index) => (

                    <tr key={`${startIndex}-${index}`}>

                      <td>

                        {formatDate(
                          item.date ||
                          item.firstAssignment?.date
                        )}

                      </td>

                      <td>

                        <span className="conflict-type">

                          {formatText(item.type)}

                        </span>

                      </td>

                      <td>

                        {displayValue(
                          item.employeeName ||
                          item.employee ||
                          item.employeeId
                        )}

                      </td>

                      <td>

                        {displayValue(
                          item.brand ||
                          item.brandName
                        )}

                      </td>

                      <td>

                        {displayValue(
                          item.process ||
                          item.processName
                        )}

                      </td>

                      <td>

                        <span
                          className={`status-badge ${
                            getSeverityClass(item.severity)
                          }`}
                        >

                          {item.severity ||
                            (activeTab === "preference"
                              ? "Warning"
                              : "—")}

                        </span>

                      </td>

                      <td className="conflict-message">

                        {item.message ||
                          item.description ||
                          item.reason ||
                          formatText(item.type)}

                      </td>

                      {/* Find Replacement Button */}

                      <td>

                        {activeTab === "mandatory" &&
                        [
                          "NO_COVERAGE",
                          "INSUFFICIENT_STAFF"
                        ].includes(item.type) ? (

                          <button
                            className="btn btn-secondary replacement-action"
                            onClick={() => {
                              setNotice("");
                              setSelectedConflict(item);
                            }}
                          >

                            <Users size={16} />

                            Find Replacement

                          </button>

                        ) : (

                          "—"

                        )}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

            {/* Pagination */}

            <div className="roster-pagination">

              <p>

                Showing {startIndex + 1} to{" "}

                {Math.min(
                  startIndex + PAGE_SIZE,
                  filteredRecords.length
                )}

                {" "}of{" "}

                {filteredRecords.length} records

              </p>

              <div className="pagination-buttons">

                <button
                  className="btn btn-secondary"
                  disabled={currentPage === 1}
                  onClick={() =>
                    setPage(currentPage - 1)
                  }
                >

                  <ChevronLeft size={16} />

                  Previous

                </button>

                <span>

                  Page {currentPage} of {totalPages}

                </span>

                <button
                  className="btn btn-secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage(currentPage + 1)
                  }
                >

                  Next

                  <ChevronRight size={16} />

                </button>

              </div>

            </div>

          </>

        )}

      </div>

      {/* Replacement Suggestions Modal */}

      {selectedConflict && (

        <ReplacementModal

          conflict={selectedConflict}

          onClose={() =>
            setSelectedConflict(null)
          }

          onSaved={handleReplacementSaved}

        />

      )}

    </div>
  );
}

export default Conflicts;
