
import { useEffect, useState } from "react";
import { X, Users, RefreshCw } from "lucide-react";
import api from "../services/api";
import "../styles/replacement.css";

export default function ReplacementModal({
  conflict,
  onClose,
  onSaved
}) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [remarks, setRemarks] = useState(
    "Manager applied suggested staffing replacement."
  );

  const brand =
    conflict.brand?.brandName ||
    conflict.brandName ||
    conflict.brand;

  const process =
    conflict.process?.processName ||
    conflict.processName ||
    conflict.process;

  const date = String(conflict.date).slice(0, 10);

  const params = { date, brand, process };

  const load = async () => {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await api.get(
        "/rosters/suggest-replacements",
        { params }
      );

      setResult(response.data);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [date, brand, process]);

  const apply = async candidate => {
    if (!remarks.trim() || !candidate.rosterId) {
      return;
    }

    if (
      !window.confirm(
        `Assign ${candidate.employeeName} to ${brand} / ${process}?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      // Refresh eligibility before saving

      const { data } = await api.get(
        "/rosters/suggest-replacements",
        { params }
      );

      const fresh = (data.suggestions || []).find(
        s =>
          s.rosterId === candidate.rosterId &&
          s.assignmentId === candidate.assignmentId
      );

      if (!fresh || data.shortage <= 0) {
        setResult(data);

        setError(
          "Availability or coverage changed. Review the refreshed suggestions."
        );

        return;
      }

      const response = await api.put(
        `/rosters/${fresh.rosterId}`,
        {
          status: fresh.proposedStatus || "Working",

          assignments: fresh.proposedAssignments.map(
            a => a._id || a
          ),

          remarks: remarks.trim()
        }
      );

      onSaved(response.data);

    } catch (err) {
      setError(
        (err.response?.data?.message || err.message) +
        " Refresh suggestions before retrying; the save may have reached the server."
      );

      setResult(null);

    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="replacement-overlay">

      <section
        className="replacement-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="replacement-title"
      >

        <header>

          <div>
            <h2 id="replacement-title">
              Find Replacement
            </h2>

            <p>
              {date} · {brand} · {process}
            </p>
          </div>

          <button
            className="btn btn-secondary"
            disabled={saving}
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} />
          </button>

        </header>

        <div className="replacement-body">

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {loading && (
            <div className="loading-state">
              Checking eligible employees...
            </div>
          )}

          {!loading && !result && (
            <button
              className="btn btn-secondary"
              disabled={saving}
              onClick={load}
            >
              <RefreshCw size={16} />
              Refresh Suggestions
            </button>
          )}

          {result && (
            <>

              <div className="replacement-stats">

                {[
                  ["Required Staff", result.requiredStaff],
                  ["Current Coverage", result.currentCoverage],
                  ["Shortage", result.shortage]
                ].map(([label, value]) => (

                  <div key={label}>
                    <p>{label}</p>
                    <strong>{value}</strong>
                  </div>

                ))}

              </div>

              <h3>
                Eligible Employees (
                {result.suggestions?.length || 0})
              </h3>

              {!result.suggestions?.length && (
                <div className="empty-state">
                  No eligible replacement found.
                  Review assignments, staffing and
                  availability. Do not override
                  mandatory rules.
                </div>
              )}

              <div className="form-group">

                <label htmlFor="replacement-remarks">
                  Manager Remarks
                </label>

                <textarea
                  id="replacement-remarks"
                  className="form-control"
                  rows={2}
                  value={remarks}
                  disabled={saving}
                  onChange={e =>
                    setRemarks(e.target.value)
                  }
                />

              </div>

              {(result.suggestions || []).map(s => (

                <article
                  className="replacement-candidate"
                  key={`${s.employeeMongoId}-${s.assignmentId}`}
                >

                  <div>

                    <h3>
                      {s.employeeName} ({s.employeeId})
                    </h3>

                    <p>
                      {typeof s.pod === "object"
                        ? s.pod?.podName
                        : s.pod}
                      {" · "}
                      {s.currentStatus}
                    </p>

                    <p>
                      Shift: {s.shiftStart} – {s.shiftEnd}
                    </p>

                    <p>
                      Existing workload: {s.existingWorkload}
                    </p>

                    <p>
                      Preference score:
                      {" "}
                      <strong>
                        {s.preferenceScore}/100
                      </strong>
                    </p>

                    {(s.preferenceWarnings || []).map(
                      (w, i) => (

                        <p
                          className="text-warning"
                          key={i}
                        >
                          {typeof w === "string"
                            ? w
                            : w.message ||
                              w.type ||
                              "Preference mismatch"}
                        </p>

                      )
                    )}

                  </div>

                  <button
                    className="btn btn-primary"
                    disabled={
                      saving ||
                      !remarks.trim() ||
                      !s.rosterId ||
                      result.shortage <= 0
                    }
                    onClick={() => apply(s)}
                  >

                    <Users size={16} />

                    {saving
                      ? "Saving..."
                      : "Apply Replacement"}

                  </button>

                </article>

              ))}

              {!!result.excludedEmployees?.length && (

                <details>

                  <summary>
                    Excluded employees (
                    {result.excludedEmployees.length})
                  </summary>

                  {result.excludedEmployees.map((s, i) => (

                    <p key={i}>

                      {s.employeeName ||
                        s.employeeId ||
                        "Employee"}

                      {": "}

                      {Array.isArray(s.reasons)
                        ? s.reasons.map(r =>
                            typeof r === "string"
                              ? r
                              : r.message || r.type
                          ).join(", ")
                        : s.reason || "Not eligible"}

                    </p>

                  ))}

                </details>

              )}

            </>
          )}

        </div>

        <footer>

          <button
            className="btn btn-secondary"
            disabled={saving}
            onClick={onClose}
          >
            Close
          </button>

        </footer>

      </section>

    </div>
  );
}
