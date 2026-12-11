import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Save,
  Search,
  CheckCircle,
  AlertTriangle
} from "lucide-react";

import {
  leaveService,
  employeeService
} from "../services/masterDataService";

const initialValues = {
  employee: "",
  leaveType: "Planned Leave",
  startDate: "",
  endDate: "",
  reason: "",
  status: "Pending"
};

const formatDate = date =>
  date
    ? new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
      })
    : "—";

const formatMonth = (month, year) =>
  new Date(Date.UTC(year, month - 1, 1))
    .toLocaleDateString("en-GB", {
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    });

export default function Leaves() {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");

  const [regeneration, setRegeneration] =
    useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialValues);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [leaveData, employeeData] =
        await Promise.all([
          leaveService.getAll(),
          employeeService.getAll()
        ]);

      setRecords(leaveData);
      setEmployees(employeeData);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load leave records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateField = (name, value) => {
    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...initialValues });
    setFormError("");
    setShowModal(true);
  };

  const openEdit = record => {
    setEditingId(record._id);

    setForm({
      employee:
        record.employee?._id ||
        record.employee ||
        "",

      leaveType: record.leaveType,
      startDate: record.startDate?.slice(0, 10) || "",
      endDate: record.endDate?.slice(0, 10) || "",
      reason: record.reason || "",
      status: record.status || "Pending"
    });

    setFormError("");
    setShowModal(true);
  };

  const handleSave = async event => {
    event.preventDefault();
    setFormError("");

    if (!form.employee) {
      setFormError("Select an employee.");
      return;
    }

    if (!form.startDate || !form.endDate) {
      setFormError("Select both leave dates.");
      return;
    }

    if (form.endDate < form.startDate) {
      setFormError(
        "End date cannot be earlier than start date."
      );
      return;
    }

    const employee = employees.find(
      item => item._id === form.employee
    );

    if (!employee || employee.isActive === false) {
      setFormError("Select an active employee.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");
      setRegeneration(null);

      const payload = {
        employee: form.employee,
        leaveType: form.leaveType,
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason.trim(),
        status: form.status
      };

      let response;

      if (editingId) {
        response = await leaveService.update(
          editingId,
          payload
        );

        setMessage(
          response.message ||
          "Leave record updated successfully."
        );

      } else {
        response = await leaveService.create(payload);

        setMessage(
          response.message ||
          "Leave record created successfully."
        );
      }

      setRegeneration(
        response.regeneration || null
      );

      setShowModal(false);
      await loadData();

    } catch (err) {
      setFormError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save leave record. Refresh before retrying."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async record => {
    const confirmed = window.confirm(
      `Delete this ${record.leaveType} record?`
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");
      setRegeneration(null);

      const response = await leaveService.remove(
        record._id
      );

      setMessage(
        response.message ||
        "Leave record deleted successfully."
      );

      setRegeneration(
        response.regeneration || null
      );

      await loadData();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to delete leave record. Refresh before retrying."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredRecords = records.filter(record => {
    const text = [
      record.employee?.employeeId,
      record.employee?.name,
      record.leaveType,
      record.status,
      record.reason
    ].filter(Boolean).join(" ").toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (!statusFilter ||
        record.status === statusFilter) &&
      (!typeFilter ||
        record.leaveType === typeFilter)
    );
  });

  const approved = records.filter(
    item => item.status === "Approved"
  ).length;

  const pending = records.filter(
    item => item.status === "Pending"
  ).length;

  const rejected = records.filter(
    item => item.status === "Rejected"
  ).length;

  const statusClass = status => {
    if (status === "Approved") return "status-success";
    if (status === "Rejected") return "status-danger";
    return "status-warning";
  };

  const regenerationWarning =
    regeneration?.failed ||
    regeneration?.failedMonths > 0 ||
    regeneration?.reviewRequiredMonths > 0 ||
    regeneration?.results?.some(
      item => item.isValid === false
    );

  return (
    <div className="roster-page">

      <div className="dashboard-heading">
        <div>
          <h2>Leaves & Comp Off</h2>
          <p>
            Manage employee leaves, compensatory offs
            and availability.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={openAdd}
          disabled={saving || loading}
        >
          <Plus size={18} />
          Add Leave
        </button>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {saving && (
        <div className="roster-message">
          <RefreshCw size={17} />
          {" "}Processing leave changes and checking
          affected monthly rosters. Please wait...
        </div>
      )}

      {message && (
        <div className="roster-message">
          <CheckCircle size={17} />
          {" "}{message}
        </div>
      )}

      {/* Automatic regeneration feedback */}

      {regeneration && (
        <div
          className="card"
          role="status"
          style={{
            marginBottom: "20px",
            padding: "20px",
            borderLeft: `4px solid ${
              regenerationWarning
                ? "#d97706"
                : "#16a34a"
            }`
          }}
        >

          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px"
          }}>

            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "10px"
            }}>

              {regenerationWarning ? (
                <AlertTriangle
                  size={23}
                  color="#d97706"
                />
              ) : (
                <CheckCircle
                  size={23}
                  color="#16a34a"
                />
              )}

              <h3 className="card-title">
                Automatic Roster Regeneration
              </h3>

            </div>

            <button
              className="btn btn-secondary"
              onClick={() => setRegeneration(null)}
              aria-label="Dismiss regeneration results"
            >
              <X size={17} />
            </button>

          </div>

          <p style={{
            color: "#64748b",
            margin: "12px 0"
          }}>
            {regeneration.message}
          </p>

          {regeneration.failed && (
            <div className="error-message">
              {regeneration.error ||
                "Regeneration failed."}
              {" "}Review and regenerate the affected
              draft roster manually.
            </div>
          )}

          {regeneration.triggered &&
            !regeneration.failed && (
              <>

                <div style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: "12px",
                  margin: "16px 0"
                }}>

                  {[
                    {
                      label: "Affected Months",
                      value:
                        regeneration.totalAffectedMonths || 0,
                      color: "#2563eb"
                    },
                    {
                      label: "Regenerated",
                      value:
                        regeneration.regeneratedMonths || 0,
                      color: "#16a34a"
                    },
                    {
                      label: "Review Required",
                      value:
                        regeneration.reviewRequiredMonths || 0,
                      color: "#d97706"
                    },
                    {
                      label: "Skipped",
                      value:
                        regeneration.skippedMonths || 0,
                      color: "#64748b"
                    },
                    {
                      label: "Failed",
                      value:
                        regeneration.failedMonths || 0,
                      color: "#dc2626"
                    }
                  ].map(item => (
                    <div
                      key={item.label}
                      style={{
                        padding: "14px",
                        borderRadius: "8px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0"
                      }}
                    >
                      <p className="stat-label">
                        {item.label}
                      </p>

                      <h2 style={{
                        color: item.color,
                        margin: "6px 0 0"
                      }}>
                        {item.value}
                      </h2>
                    </div>
                  ))}

                </div>

                {(regeneration.results || []).map(
                  result => (
                    <div
                      key={`${result.year}-${result.month}`}
                      style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                        padding: "16px",
                        marginTop: "12px",
                        background: "#f8fafc"
                      }}
                    >

                      <div style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "10px"
                      }}>

                        <strong>
                          {formatMonth(
                            result.month,
                            result.year
                          )}
                        </strong>

                        <span className={`status-badge ${
                          result.status === "Regenerated"
                            ? "status-success"
                            : result.status === "Failed"
                            ? "status-danger"
                            : "status-warning"
                        }`}>
                          {result.status}
                        </span>

                      </div>

                      <p style={{
                        color: "#64748b",
                        margin: "10px 0"
                      }}>
                        {result.message}
                      </p>

                      {result.status === "Regenerated" && (
                        <div style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(180px, 1fr))",
                          gap: "12px",
                          fontSize: "14px"
                        }}>

                          <div>
                            Regenerated Records:{" "}
                            <strong>
                              {result.generatedRecords}
                            </strong>
                          </div>

                          <div>
                            Preserved Records:{" "}
                            <strong>
                              {result.preservedRecords}
                            </strong>
                          </div>

                          <div>
                            Total Roster Records:{" "}
                            <strong>
                              {result.totalRosterRecords}
                            </strong>
                          </div>

                          <div>
                            Scheduling Conflicts:{" "}
                            <strong style={{
                              color:
                                result.totalConflicts > 0
                                  ? "#dc2626"
                                  : "#16a34a"
                            }}>
                              {result.totalConflicts}
                            </strong>
                          </div>

                          <div>
                            Shift Overlaps:{" "}
                            <strong>
                              {result.shiftOverlapConflicts}
                            </strong>
                          </div>

                          <div>
                            Preference Warnings:{" "}
                            <strong style={{
                              color: "#d97706"
                            }}>
                              {result.totalPreferenceWarnings}
                            </strong>
                          </div>

                        </div>
                      )}

                      {result.status ===
                        "Manager Review Required" && (
                          <div className="edit-warning">
                            Published records:{" "}
                            {result.publishedRecords}
                            <p>
                              Published roster was protected.
                              Review the affected roster
                              before unpublishing or making
                              changes.
                            </p>
                          </div>
                        )}

                      {result.isValid === false && (
                        <div
                          className="edit-warning"
                          style={{ marginTop: "12px" }}
                        >
                          <AlertTriangle size={16} />
                          {" "}
                          {result.totalConflicts} scheduling
                          conflicts require manager review
                          before publication.
                        </div>
                      )}

                    </div>
                  )
                )}

              </>
            )}

        </div>
      )}

      <div className="roster-summary-grid">

        <div className="card stat-card">
          <p className="stat-label">Total Records</p>
          <h2 className="stat-value">
            {records.length}
          </h2>
        </div>

        <div className="card stat-card">
          <p className="stat-label">Approved</p>
          <h2
            className="stat-value"
            style={{ color: "#16a34a" }}
          >
            {approved}
          </h2>
        </div>

        <div className="card stat-card">
          <p className="stat-label">Pending</p>
          <h2
            className="stat-value"
            style={{ color: "#d97706" }}
          >
            {pending}
          </h2>
        </div>

        <div className="card stat-card">
          <p className="stat-label">Rejected</p>
          <h2
            className="stat-value"
            style={{ color: "#dc2626" }}
          >
            {rejected}
          </h2>
        </div>

      </div>

      <div className="card">

        <div className="roster-filter-grid">

          <div className="form-group">
            <label>Search</label>
            <input
              className="form-control"
              placeholder="Search employee or leave..."
              value={search}
              onChange={event =>
                setSearch(event.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label>Leave Status</label>
            <select
              className="form-control"
              value={statusFilter}
              onChange={event =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div className="form-group">
            <label>Leave Type</label>
            <select
              className="form-control"
              value={typeFilter}
              onChange={event =>
                setTypeFilter(event.target.value)
              }
            >
              <option value="">All Leave Types</option>
              <option value="Planned Leave">
                Planned Leave
              </option>
              <option value="Comp Off">
                Comp Off
              </option>
              <option value="Unavailable">
                Unavailable
              </option>
            </select>
          </div>

        </div>

        <div style={{
          display: "flex",
          gap: "10px",
          margin: "16px 0"
        }}>

          <button
            className="btn btn-secondary"
            onClick={loadData}
            disabled={loading || saving}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            className="btn btn-secondary"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
              setTypeFilter("");
            }}
          >
            <Search size={17} />
            Clear Filters
          </button>

        </div>

        {loading ? (
          <div className="loading-state">
            Loading leave records...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="empty-state">
            No leave records found.
          </div>
        ) : (
          <div className="table-container">

            <table className="data-table">

              <thead>
                <tr>
                  <th>Employee ID</th>
                  <th>Employee Name</th>
                  <th>Leave Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {filteredRecords.map(record => (
                  <tr key={record._id}>

                    <td>
                      {record.employee?.employeeId || "—"}
                    </td>

                    <td>
                      {record.employee?.name || "—"}
                    </td>

                    <td>
                      <span className="status-badge status-info">
                        {record.leaveType}
                      </span>
                    </td>

                    <td>
                      {formatDate(record.startDate)}
                    </td>

                    <td>
                      {formatDate(record.endDate)}
                    </td>

                    <td>
                      {record.reason || "—"}
                    </td>

                    <td>
                      <span className={`status-badge ${
                        statusClass(record.status)
                      }`}>
                        {record.status}
                      </span>
                    </td>

                    <td>
                      <div style={{
                        display: "flex",
                        gap: "8px"
                      }}>

                        <button
                          className="btn btn-secondary"
                          onClick={() => openEdit(record)}
                          disabled={saving}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          className="btn btn-secondary"
                          style={{ color: "#dc2626" }}
                          onClick={() => handleDelete(record)}
                          disabled={saving}
                          title="Delete leave"
                          aria-label="Delete leave"
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

        <div className="roster-pagination">
          Showing {filteredRecords.length} of{" "}
          {records.length} records
        </div>

      </div>

      {showModal && (
        <div className="modal-overlay">

          <div
            className="roster-edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-modal-title"
          >

            <div className="modal-header">

              <div>
                <h2 id="leave-modal-title">
                  {editingId ? "Edit Leave" : "Add Leave"}
                </h2>

                <p>
                  Enter employee leave details.
                </p>
              </div>

              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
                disabled={saving}
                aria-label="Close"
              >
                <X size={22} />
              </button>

            </div>

            <form onSubmit={handleSave}>

              <div className="modal-body">

                {formError && (
                  <div className="error-message">
                    {formError}
                  </div>
                )}

                <div className="form-group">
                  <label>Employee *</label>

                  <select
                    className="form-control"
                    value={form.employee}
                    onChange={event =>
                      updateField(
                        "employee",
                        event.target.value
                      )
                    }
                    required
                  >
                    <option value="">
                      Select Employee
                    </option>

                    {employees
                      .filter(item =>
                        item.isActive !== false ||
                        item._id === form.employee
                      )
                      .map(item => (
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
                  <label>Leave Type *</label>

                  <select
                    className="form-control"
                    value={form.leaveType}
                    onChange={event =>
                      updateField(
                        "leaveType",
                        event.target.value
                      )
                    }
                    required
                  >
                    <option value="Planned Leave">
                      Planned Leave
                    </option>

                    <option value="Comp Off">
                      Comp Off
                    </option>

                    <option value="Unavailable">
                      Unavailable
                    </option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Start Date *</label>

                  <input
                    type="date"
                    className="form-control"
                    value={form.startDate}
                    onChange={event =>
                      updateField(
                        "startDate",
                        event.target.value
                      )
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label>End Date *</label>

                  <input
                    type="date"
                    className="form-control"
                    value={form.endDate}
                    min={form.startDate || undefined}
                    onChange={event =>
                      updateField(
                        "endDate",
                        event.target.value
                      )
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Reason</label>

                  <textarea
                    className="form-control"
                    rows={3}
                    value={form.reason}
                    placeholder="Enter leave reason..."
                    onChange={event =>
                      updateField(
                        "reason",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Approval Status *</label>

                  <select
                    className="form-control"
                    value={form.status}
                    onChange={event =>
                      updateField(
                        "status",
                        event.target.value
                      )
                    }
                    required
                  >
                    <option value="Pending">
                      Pending
                    </option>

                    <option value="Approved">
                      Approved
                    </option>

                    <option value="Rejected">
                      Rejected
                    </option>
                  </select>
                </div>

                <div className="edit-warning">
                  <p>
                    Approved leave is a mandatory
                    scheduling constraint. Availability
                    changes automatically regenerate
                    affected existing draft rosters.
                    Manual edits are preserved.
                    Published rosters require manager
                    review.
                  </p>
                </div>

                {saving && (
                  <div className="roster-message">
                    Checking and regenerating affected
                    rosters. This may take several seconds.
                    Please wait.
                  </div>
                )}

              </div>

              <div className="modal-footer">

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  <Save size={17} />

                  {saving
                    ? "Processing..."
                    : "Save Changes"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}