
import { useEffect, useState } from "react";
import { X, Save, AlertTriangle } from "lucide-react";
import api from "../services/api";

const statuses = [
  "Working",
  "Weekly Off",
  "Public Holiday",
  "Planned Leave",
  "Comp Off",
  "Unavailable"
];

function RosterEditModal({
  roster,
  onClose,
  onSaved
}) {
  const [status, setStatus] = useState(roster.status);

  const [remarks, setRemarks] = useState(
    roster.remarks || ""
  );

  const [assignments, setAssignments] = useState([]);

  const [selectedAssignments, setSelectedAssignments] =
    useState(
      (roster.assignments || []).map(
        item => item._id || item
      )
    );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const employeeId =
    roster.employee?._id || roster.employee;

  const isPublished =
    roster.publicationStatus === "Published";

  // Load employee's available assignments
  useEffect(() => {
    const loadAssignments = async () => {
      try {
        setLoading(true);

        const response = await api.get("/assignments");

        const records = response.data;

        setAssignments(
          records.filter(item =>
            item.isActive !== false &&
            String(item.employee?._id || item.employee)
              === String(employeeId)
          )
        );

      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load employee assignments."
        );
      } finally {
        setLoading(false);
      }
    };

    loadAssignments();
  }, [employeeId]);

  // Select or remove assignment
  const toggleAssignment = (id) => {
    setSelectedAssignments(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    );
  };

  // Save edited roster
  const handleSave = async (event) => {
    event.preventDefault();

    if (isPublished) {
      setError(
        "Unpublish this roster before editing."
      );
      return;
    }

    if (!remarks.trim()) {
      setError("Please enter a reason for this change.");
      return;
    }

    if (
      status === "Working" &&
      selectedAssignments.length === 0
    ) {
      setError(
        "Select at least one assignment for Working status."
      );
      return;
    }

    const activeIds = new Set(
      assignments.map(item => item._id)
    );

    if (
      status === "Working" &&
      selectedAssignments.some(id => !activeIds.has(id))
    ) {
      setError(
        "Remove inactive or unavailable assignments before saving."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await api.put(
        `/rosters/${roster._id}`,
        {
          status,
          remarks: remarks.trim(),
          assignments:
            status === "Working"
              ? selectedAssignments
              : []
        }
      );

      onSaved(response.data);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to update roster."
      );
    } finally {
      setSaving(false);
    }
  };

  const formattedDate = new Date(
    roster.date
  ).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });

  return (
    <div className="modal-overlay">

      <div
        className="roster-edit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-roster-title"
      >

        <div className="modal-header">

          <div>
            <h2 id="edit-roster-title">
              Edit Roster
            </h2>

            <p>
              Modify employee attendance and assignments.
            </p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            <X size={22} />
          </button>

        </div>

        <form onSubmit={handleSave}>

          <div className="modal-body">

            <div className="employee-info-grid">

              <div>
                <p>Employee ID</p>
                <strong>
                  {roster.employee?.employeeId || "—"}
                </strong>
              </div>

              <div>
                <p>Employee Name</p>
                <strong>
                  {roster.employee?.name || "—"}
                </strong>
              </div>

              <div>
                <p>Pod</p>
                <strong>
                  {roster.employee?.pod?.podName || "—"}
                </strong>
              </div>

              <div>
                <p>Roster Date</p>
                <strong>{formattedDate}</strong>
              </div>

            </div>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            {isPublished && (
              <div className="error-message">
                Published records cannot be edited.
                Unpublish the roster first.
              </div>
            )}

            <div className="form-group">

              <label>Attendance Status</label>

              <select
                className="form-control"
                value={status}
                disabled={saving || isPublished}
                onChange={event =>
                  setStatus(event.target.value)
                }
              >
                {statuses.map(item => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

            </div>

            {status === "Working" ? (

              <div className="form-group">

                <label>Brand / Process Assignments</label>

                {loading ? (
                  <div className="loading-state">
                    Loading assignments...
                  </div>
                ) : assignments.length === 0 ? (
                  <div className="empty-state">
                    No active assignments available.
                  </div>
                ) : (

                  <div className="edit-assignment-list">

                    {assignments.map(item => (

                      <label
                        className="edit-assignment-option"
                        key={item._id}
                      >

                        <input
                          type="checkbox"
                          checked={
                            selectedAssignments.includes(
                              item._id
                            )
                          }
                          disabled={saving || isPublished}
                          onChange={() =>
                            toggleAssignment(item._id)
                          }
                        />

                        <div>

                          <strong>
                            {item.brand?.brandName || "—"}
                          </strong>

                          <p>
                            {item.process?.processName || "—"}
                          </p>

                        </div>

                      </label>

                    ))}

                    {selectedAssignments
                      .filter(id =>
                        !assignments.some(item => item._id === id)
                      )
                      .map(id => (
                        <label
                          className="edit-assignment-option"
                          key={id}
                        >
                          <input
                            type="checkbox"
                            checked
                            disabled={saving || isPublished}
                            onChange={() => toggleAssignment(id)}
                          />
                          <span>
                            Unavailable assignment — uncheck to remove
                          </span>
                        </label>
                      ))}

                  </div>

                )}

              </div>

            ) : (

              <div className="edit-warning">

                <AlertTriangle size={20} />

                <p>
                  Changing the attendance status to {status}
                  will remove all scheduled assignments for
                  this employee on the selected date.
                </p>

              </div>

            )}

            <div className="form-group">

              <label>Reason / Manager Remarks</label>

              <textarea
                className="form-control"
                rows={4}
                value={remarks}
                disabled={saving || isPublished}
                placeholder="Enter the reason for modifying this roster..."
                onChange={event =>
                  setRemarks(event.target.value)
                }
                required
              />

            </div>

            <div className="edit-warning">

              <AlertTriangle size={20} />

              <p>
                This change may affect staffing coverage
                across multiple brands and processes.
                The system will analyse the impact and
                revalidate the monthly roster after saving.
              </p>

            </div>

          </div>

          <div className="modal-footer">

            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || loading || isPublished}
            >
              <Save size={17} />

              {saving
                ? "Saving and validating..."
                : "Save Changes"}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}

export default RosterEditModal;
