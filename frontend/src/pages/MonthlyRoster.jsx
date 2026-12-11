import { useEffect, useState } from "react";

import {
  CalendarDays,
  RefreshCw,
  WandSparkles,
  ShieldCheck,
  Send,
  Unlock,
  ChevronLeft,
  ChevronRight,
  Pencil,
  FileSpreadsheet
} from "lucide-react";

import {
  getRosters,
  generateRoster,
  validateRoster,
  publishRoster,
  unpublishRoster,
  getPublicationStatus
} from "../services/rosterService";

import {
  employeeService,
  podService,
  brandService,
  processService
} from "../services/masterDataService";

import RosterEditModal from "../components/RosterEditModal";
import ImpactAnalysis from "../components/ImpactAnalysis";

import { exportRosterToExcel } from "../utils/exportExcel";

import "../styles/rosterEdit.css";
import "../styles/impactAnalysis.css";

const months = [
  "January", "February", "March",
  "April", "May", "June",
  "July", "August", "September",
  "October", "November", "December"
];

const PAGE_SIZE = 25;

function MonthlyRoster() {
  const today = new Date();

  const [month, setMonth] = useState(
    today.getMonth() + 1
  );

  const [year, setYear] = useState(
    today.getFullYear()
  );

  const [rosters, setRosters] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [pods, setPods] = useState([]);
  const [brands, setBrands] = useState([]);
  const [processes, setProcesses] = useState([]);

  const [employee, setEmployee] = useState("");
  const [pod, setPod] = useState("");
  const [brand, setBrand] = useState("");
  const [process, setProcess] = useState("");
  const [status, setStatus] = useState("");

  const [publication, setPublication] = useState(null);
  const [validation, setValidation] = useState(null);

  const [editingRoster, setEditingRoster] = useState(null);
  const [impactResult, setImpactResult] = useState(null);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Excel export loading state
  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load dropdown data
  useEffect(() => {
    const loadMasterData = async () => {
      try {
        const [e, p, b, pr] = await Promise.all([
          employeeService.getAll(),
          podService.getAll(),
          brandService.getAll(),
          processService.getAll()
        ]);

        setEmployees(
          e.filter(item => item.isActive !== false)
        );

        setPods(
          p.filter(item => item.isActive !== false)
        );

        setBrands(
          b.filter(item => item.isActive !== false)
        );

        setProcesses(
          pr.filter(item => item.isActive !== false)
        );

      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load filter options."
        );
      }
    };

    loadMasterData();
  }, []);

  // Load monthly roster
  const loadRoster = async (resetPage = true) => {
    try {
      setLoading(true);
      setError("");

      const filters = { month, year };

      if (employee) filters.employee = employee;
      if (pod) filters.pod = pod;
      if (brand) filters.brand = brand;
      if (process) filters.process = process;

      const [records, publicationData] =
        await Promise.all([
          getRosters(filters),
          getPublicationStatus(month, year)
        ]);

      setRosters(records);
      setPublication(publicationData);

      if (resetPage !== false) {
        setPage(1);
      }

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load roster."
      );

      setRosters([]);
      setPublication(null);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setValidation(null);
    setMessage("");
    loadRoster();
  }, [month, year, employee, pod, brand, process]);

  // Generate roster
  const handleGenerate = async () => {
    const confirmed = window.confirm(
      `Generate roster for ${months[month - 1]} ${year}?`
    );

    if (!confirmed) return;

    try {
      setBusy(true);
      setError("");
      setMessage("");
      setValidation(null);

      const result = await generateRoster(
        month,
        year
      );

      setMessage(
        result.message ||
        "Monthly roster generated successfully."
      );

      await loadRoster();

      const checked = await validateRoster(
        month,
        year
      );

      setValidation(checked);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Roster generation failed."
      );

    } finally {
      setBusy(false);
    }
  };

  // Validate roster
  const handleValidate = async () => {
    try {
      setBusy(true);
      setError("");
      setMessage("");

      const result = await validateRoster(
        month,
        year
      );

      setValidation(result);

      setMessage(
        result.isValid
          ? "Roster validation successful."
          : "Validation completed. Conflicts require attention."
      );

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Roster validation failed."
      );

    } finally {
      setBusy(false);
    }
  };

  // Publish roster
  const handlePublish = async () => {
    if (!window.confirm(
      "Publish the selected monthly roster?"
    )) return;

    try {
      setBusy(true);
      setError("");
      setMessage("");

      const result = await publishRoster(
        month,
        year
      );

      setMessage(
        result.message ||
        "Roster published successfully."
      );

      await loadRoster();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Publication failed."
      );

    } finally {
      setBusy(false);
    }
  };

  // Return roster to draft
  const handleUnpublish = async () => {
    if (!window.confirm(
      "Return this monthly roster to Draft?"
    )) return;

    try {
      setBusy(true);
      setError("");
      setMessage("");

      const result = await unpublishRoster(
        month,
        year
      );

      setMessage(
        result.message ||
        "Roster returned to Draft."
      );

      await loadRoster();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to unpublish roster."
      );

    } finally {
      setBusy(false);
    }
  };

  // Refresh after a manual roster edit
  const handleRosterSaved = async (result) => {
    setEditingRoster(null);
    setImpactResult(result);

    setValidation(
      result.validationRequired
        ? null
        : (result.validation || null)
    );

    setMessage(
      result.message || "Roster changes saved."
    );

    await loadRoster(false);
  };

  // Clear filters
  const clearFilters = () => {
    setEmployee("");
    setPod("");
    setBrand("");
    setProcess("");
    setStatus("");
    setPage(1);
  };

  // Filter roster by attendance status
  const filteredRosters = rosters.filter(
    item => !status || item.status === status
  );

  // Export all filtered roster records to Excel
  const handleExportExcel = async () => {
    if (filteredRosters.length === 0) {
      setError("No roster records available to export.");
      return;
    }

    try {
      setExporting(true);
      setError("");
      setMessage("");

      await exportRosterToExcel(
        filteredRosters,
        month,
        year
      );

      setMessage(
        `Excel file generated successfully. ` +
        `${filteredRosters.length} roster records exported.`
      );

    } catch (err) {
      setError(
        err.message ||
        "Unable to export roster to Excel."
      );

    } finally {
      setExporting(false);
    }
  };

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredRosters.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const startIndex =
    (currentPage - 1) * PAGE_SIZE;

  const visibleRosters = filteredRosters.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  // Format date
  const formatDate = date =>
    new Date(date).toLocaleDateString(
      "en-GB",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
      }
    );

  // Get status colour
  const getStatusClass = value => {
    switch (value) {
      case "Working":
        return "status-success";

      case "Weekly Off":
        return "status-neutral";

      case "Public Holiday":
        return "status-info";

      case "Planned Leave":
      case "Comp Off":
        return "status-warning";

      case "Unavailable":
        return "status-danger";

      default:
        return "status-neutral";
    }
  };

  const publicationStatus =
    publication?.publicationStatus ||
    "Not Generated";

  const disabled =
    busy ||
    loading ||
    exporting ||
    Boolean(editingRoster) ||
    Boolean(impactResult);

  return (
    <div className="roster-page">

      {/* Page heading */}
      <div className="dashboard-heading">

        <div>
          <h2>Monthly Roster Management</h2>

          <p>
            Generate, review, validate and publish
            employee schedules.
          </p>
        </div>

        <span
          className={`status-badge ${
            publicationStatus === "Published"
              ? "status-success"
              : "status-warning"
          }`}
        >
          {publicationStatus}
        </span>

      </div>

      {/* Month selection and actions */}
      <div className="card roster-toolbar">

        <div className="roster-period">

          <CalendarDays size={22} />

          <select
            className="form-control"
            value={month}
            disabled={disabled}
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
            disabled={disabled}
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

        </div>

        <div className="roster-actions">

          <button
            className="btn btn-secondary"
            onClick={() => loadRoster()}
            disabled={disabled}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={
              disabled ||
              publicationStatus === "Published"
            }
          >
            <WandSparkles size={17} />
            Generate Roster
          </button>

          <button
            className="btn btn-secondary"
            onClick={handleValidate}
            disabled={
              disabled ||
              !publication?.totalRosterRecords
            }
          >
            <ShieldCheck size={17} />
            Validate
          </button>

          {publicationStatus === "Published" ||
           publicationStatus === "Partially Published" ? (

            <button
              className="btn btn-secondary"
              onClick={handleUnpublish}
              disabled={disabled}
            >
              <Unlock size={17} />
              Unpublish
            </button>

          ) : (

            <button
              className="btn btn-success"
              onClick={handlePublish}
              disabled={
                disabled ||
                !publication?.totalRosterRecords
              }
            >
              <Send size={17} />
              Publish
            </button>

          )}

        </div>

      </div>

      {/* Messages */}
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {message && (
        <div className="roster-message">
          {message}
        </div>
      )}

      {busy && (
        <div className="loading-state">
          Processing roster. Please wait...
        </div>
      )}

      {exporting && (
        <div className="loading-state">
          Generating Excel file. Please wait...
        </div>
      )}

      {/* Monthly statistics */}
      <div className="roster-summary-grid">

        <div className="card">
          <p className="stat-label">
            Total Monthly Records
          </p>

          <h2 className="stat-value">
            {publication?.totalRosterRecords ?? "—"}
          </h2>
        </div>

        <div className="card">
          <p className="stat-label">
            Draft Records
          </p>

          <h2 className="stat-value">
            {publication?.draftRecords ?? "—"}
          </h2>
        </div>

        <div className="card">
          <p className="stat-label">
            Published Records
          </p>

          <h2 className="stat-value">
            {publication?.publishedRecords ?? "—"}
          </h2>
        </div>

        <div className="card">
          <p className="stat-label">
            Filtered Records
          </p>

          <h2 className="stat-value">
            {filteredRosters.length}
          </h2>
        </div>

      </div>

      {/* Validation results */}
      {validation && (
        <div className="card">

          <h3 className="card-title">
            Validation Results
          </h3>

          <div className="roster-summary-grid">

            <div>
              <p className="stat-label">
                Mandatory Conflicts
              </p>

              <h2 style={{ color: "#dc2626" }}>
                {validation.totalConflicts}
              </h2>
            </div>

            <div>
              <p className="stat-label">
                Shift Overlaps
              </p>

              <h2>
                {validation.shiftOverlapConflicts}
              </h2>
            </div>

            <div>
              <p className="stat-label">
                Preference Warnings
              </p>

              <h2 style={{ color: "#d97706" }}>
                {validation.totalPreferenceWarnings}
              </h2>
            </div>

            <div>
              <p className="stat-label">
                Validation Status
              </p>

              <span
                className={`status-badge ${
                  validation.isValid
                    ? "status-success"
                    : "status-danger"
                }`}
              >
                {validation.isValid
                  ? "Valid"
                  : "Conflicts Detected"}
              </span>
            </div>

          </div>

        </div>
      )}

      {/* Filters */}
      <div className="card">

        <h3 className="card-title">
          Roster Filters
        </h3>

        <div className="roster-filter-grid">

          <div className="form-group">

            <label>Employee</label>

            <select
              className="form-control"
              value={employee}
              disabled={disabled}
              onChange={e =>
                setEmployee(e.target.value)
              }
            >
              <option value="">
                All Employees
              </option>

              {employees.map(item => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.employeeId} - {item.name}
                </option>
              ))}
            </select>

          </div>

          <div className="form-group">

            <label>Pod</label>

            <select
              className="form-control"
              value={pod}
              disabled={disabled}
              onChange={e =>
                setPod(e.target.value)
              }
            >
              <option value="">All Pods</option>

              {pods.map(item => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.podName}
                </option>
              ))}
            </select>

          </div>

          <div className="form-group">

            <label>Brand</label>

            <select
              className="form-control"
              value={brand}
              disabled={disabled}
              onChange={e =>
                setBrand(e.target.value)
              }
            >
              <option value="">All Brands</option>

              {brands.map(item => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.brandName}
                </option>
              ))}
            </select>

          </div>

          <div className="form-group">

            <label>Process</label>

            <select
              className="form-control"
              value={process}
              disabled={disabled}
              onChange={e =>
                setProcess(e.target.value)
              }
            >
              <option value="">
                All Processes
              </option>

              {processes.map(item => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.processName}
                </option>
              ))}
            </select>

          </div>

          <div className="form-group">

            <label>Attendance Status</label>

            <select
              className="form-control"
              value={status}
              disabled={disabled}
              onChange={e => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option>Working</option>
              <option>Weekly Off</option>
              <option>Public Holiday</option>
              <option>Planned Leave</option>
              <option>Comp Off</option>
              <option>Unavailable</option>
            </select>

          </div>

          <div className="form-group">

            <label>Filter Actions</label>

            <button
              className="btn btn-secondary"
              onClick={clearFilters}
              disabled={disabled}
            >
              Clear Filters
            </button>

          </div>

        </div>

      </div>

      {/* Roster table */}
      <div className="card">

        {/* Table heading and Excel export */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "18px"
          }}
        >

          <div>

            <h3
              className="card-title"
              style={{ marginBottom: "5px" }}
            >
              {months[month - 1]} {year} Roster
            </h3>

            <p
              style={{
                fontSize: "13px",
                color: "#64748b",
                margin: 0
              }}
            >
              {filteredRosters.length} matching records
            </p>

          </div>

          <button
            type="button"
            className="btn btn-success"
            onClick={handleExportExcel}
            disabled={
              disabled ||
              filteredRosters.length === 0
            }
            title="Download all matching roster records as Excel"
          >
            <FileSpreadsheet size={18} />

            {exporting
              ? "Exporting..."
              : "Export Excel"}
          </button>

        </div>

        {loading ? (

          <div className="loading-state">
            Loading roster records...
          </div>

        ) : filteredRosters.length === 0 ? (

          <div className="empty-state">
            No matching roster records found.
          </div>

        ) : (

          <>

            <div className="table-container">

              <table className="data-table">

                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Employee ID</th>
                    <th>Employee Name</th>
                    <th>Pod</th>
                    <th>Status</th>
                    <th>Brand / Process</th>
                    <th>Publication</th>
                    <th>Source</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>

                  {visibleRosters.map(item => (
                    <tr key={item._id}>

                      <td>
                        {formatDate(item.date)}
                      </td>

                      <td>
                        {item.employee?.employeeId || "—"}
                      </td>

                      <td>
                        {item.employee?.name || "—"}
                      </td>

                      <td>
                        {item.employee?.pod?.podName || "—"}
                      </td>

                      <td>
                        <span
                          className={`status-badge ${
                            getStatusClass(item.status)
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td>

                        {item.assignments?.length > 0 ? (

                          <div className="assignment-list">

                            {item.assignments.map(a => (
                              <div
                                className="assignment-item"
                                key={a._id || a}
                              >
                                <strong>
                                  {a.brand?.brandName || "—"}
                                </strong>

                                <span>
                                  {a.process?.processName || "—"}
                                </span>
                              </div>
                            ))}

                          </div>

                        ) : "—"}

                      </td>

                      <td>
                        <span
                          className={`status-badge ${
                            item.publicationStatus === "Published"
                              ? "status-success"
                              : "status-warning"
                          }`}
                        >
                          {item.publicationStatus}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`status-badge ${
                            item.isManuallyEdited
                              ? "status-info"
                              : "status-neutral"
                          }`}
                        >
                          {item.isManuallyEdited
                            ? "Manual"
                            : "Automatic"}
                        </span>
                      </td>

                      <td>

                        <button
                          type="button"
                          className="roster-edit-button"
                          disabled={
                            disabled ||
                            item.publicationStatus === "Published"
                          }
                          onClick={() =>
                            setEditingRoster(item)
                          }
                          title={
                            item.publicationStatus === "Published"
                              ? "Unpublish before editing"
                              : "Edit roster"
                          }
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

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
                  filteredRosters.length
                )}{" "}
                of {filteredRosters.length} records
              </p>

              <div className="pagination-buttons">

                <button
                  className="btn btn-secondary"
                  disabled={
                    disabled || currentPage === 1
                  }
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
                  disabled={
                    disabled || currentPage >= totalPages
                  }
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

      {/* Roster edit modal */}
      {editingRoster && (
        <RosterEditModal
          key={editingRoster._id}
          roster={editingRoster}
          onClose={() => setEditingRoster(null)}
          onSaved={handleRosterSaved}
        />
      )}

      {/* Impact analysis modal */}
      {impactResult && (
        <ImpactAnalysis
          result={impactResult}
          onClose={() => setImpactResult(null)}
        />
      )}

    </div>
  );
}

export default MonthlyRoster;