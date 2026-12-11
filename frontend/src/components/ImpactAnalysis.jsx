
import {
  X,
  AlertTriangle,
  CheckCircle,
  Network,
  BriefcaseBusiness,
  Workflow,
  ArrowRight,
  ShieldCheck
} from "lucide-react";

function ImpactAnalysis({ result, onClose }) {
  if (!result) return null;

  const impact = result.impactAnalysis;
  const validation = result.validation;

  const formatText = (value) =>
    String(value || "—").replace(/_/g, " ");

  const formatDate = (value) =>
    value
      ? new Date(value).toLocaleDateString(
          "en-GB",
          {
            day: "2-digit",
            month: "long",
            year: "numeric",
            timeZone: "UTC"
          }
        )
      : "—";

  const getSeverityClass = (severity) => {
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

  const getImpactClass = (type) => {
    switch (type) {
      case "NO_COVERAGE":
      case "INSUFFICIENT_STAFF":
        return "status-danger";

      case "COVERAGE_REDUCED":
      case "MISSING_WORKING_RULE":
        return "status-warning";

      case "COVERAGE_IMPROVED":
        return "status-success";

      default:
        return "status-neutral";
    }
  };

  return (
    <div className="modal-overlay">

      <div
        className="impact-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="impact-title"
      >

        {/* Header */}
        <div className="modal-header">

          <div>
            <h2 id="impact-title">
              Roster Impact Analysis
            </h2>

            <p>
              Review the consequences of the roster change.
            </p>
          </div>

          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={22} />
          </button>

        </div>

        <div className="modal-body">

          {/* Save confirmation */}
          <div className="impact-success">

            <CheckCircle size={22} />

            <div>
              <strong>Roster Changes Saved</strong>

              <p>
                {result.message ||
                  "The employee roster has been updated."}
              </p>
            </div>

          </div>

          {result.validationRequired && (
            <div className="edit-warning">
              <AlertTriangle size={20} />

              <p>
                Changes were saved, but automatic
                validation could not be completed.
                Please validate the roster again.
              </p>
            </div>
          )}

          {impact ? (
            <>

              {/* Employee details */}
              <div className="employee-info-grid">

                <div>
                  <p>Employee ID</p>
                  <strong>{impact.employeeId}</strong>
                </div>

                <div>
                  <p>Employee Name</p>
                  <strong>{impact.employee}</strong>
                </div>

                <div>
                  <p>Roster Date</p>
                  <strong>
                    {formatDate(impact.date)}
                  </strong>
                </div>

                <div>
                  <p>Attendance Change</p>

                  <div className="impact-status-change">

                    <span className="status-badge status-neutral">
                      {impact.previousStatus}
                    </span>

                    <ArrowRight size={16} />

                    <span className="status-badge status-info">
                      {impact.updatedStatus}
                    </span>

                  </div>
                </div>

              </div>

              {/* Cross-brand warning */}
              {impact.isCrossBrandImpact && (
                <div className="edit-warning">

                  <Network size={22} />

                  <div>
                    <strong>
                      Cross-Brand Impact Detected
                    </strong>

                    <p>
                      This employee's roster change affects
                      multiple brands. Review the staffing
                      coverage before publishing the roster.
                    </p>
                  </div>

                </div>
              )}

              {/* Impact summary cards */}
              <div className="impact-summary-grid">

                <div className="impact-summary-card">

                  <BriefcaseBusiness size={22} />

                  <p>Affected Brands</p>

                  <h2>
                    {impact.totalAffectedBrands ?? 0}
                  </h2>

                </div>

                <div className="impact-summary-card">

                  <Workflow size={22} />

                  <p>Affected Processes</p>

                  <h2>
                    {impact.totalAffectedProcesses ?? 0}
                  </h2>

                </div>

                <div className="impact-summary-card">

                  <Network size={22} />

                  <p>Affected Brand / Process Pairs</p>

                  <h2>
                    {impact.totalAffectedBrandProcesses ?? 0}
                  </h2>

                </div>

                <div className="impact-summary-card">

                  <AlertTriangle
                    size={22}
                    color="#dc2626"
                  />

                  <p>High Severity Impacts</p>

                  <h2 className="text-danger">
                    {impact.highSeverityImpacts ?? 0}
                  </h2>

                </div>

              </div>

              {/* Affected brands */}
              <div className="impact-section">

                <h3>Affected Brands</h3>

                <div className="impact-tag-list">

                  {impact.affectedBrands?.length > 0
                    ? impact.affectedBrands.map(
                        (brand, index) => (
                          <span
                            className="impact-tag"
                            key={index}
                          >
                            {brand}
                          </span>
                        )
                      )
                    : <p>No affected brands.</p>}

                </div>

              </div>

              {/* Affected processes */}
              <div className="impact-section">

                <h3>Affected Processes</h3>

                <div className="impact-tag-list">

                  {impact.affectedProcesses?.length > 0
                    ? impact.affectedProcesses.map(
                        (process, index) => (
                          <span
                            className="impact-tag"
                            key={index}
                          >
                            {process}
                          </span>
                        )
                      )
                    : <p>No affected processes.</p>}

                </div>

              </div>

              {/* Detailed impact table */}
              <div className="impact-section">

                <h3>Staffing Coverage Impact</h3>

                {impact.impacts?.length > 0 ? (

                  <div className="table-container">

                    <table className="data-table impact-table">

                      <thead>
                        <tr>
                          <th>Brand</th>
                          <th>Process</th>
                          <th>Required</th>
                          <th>Before</th>
                          <th>After</th>
                          <th>Shortage</th>
                          <th>Impact</th>
                          <th>Severity</th>
                        </tr>
                      </thead>

                      <tbody>

                        {impact.impacts.map(
                          (item, index) => (

                            <tr key={index}>

                              <td>{item.brand}</td>

                              <td>{item.process}</td>

                              <td>
                                {item.requiredStaff ?? "—"}
                              </td>

                              <td>
                                {item.beforeCoverage ?? "—"}
                              </td>

                              <td>
                                <strong
                                  className={
                                    item.shortageAfter > 0
                                      ? "text-danger"
                                      : "text-success"
                                  }
                                >
                                  {item.afterCoverage ?? "—"}
                                </strong>
                              </td>

                              <td>
                                {item.shortageAfter ?? "—"}
                              </td>

                              <td>
                                <span
                                  className={`status-badge ${
                                    getImpactClass(
                                      item.impactType
                                    )
                                  }`}
                                >
                                  {formatText(item.impactType)}
                                </span>
                              </td>

                              <td>
                                <span
                                  className={`status-badge ${
                                    getSeverityClass(
                                      item.severity
                                    )
                                  }`}
                                >
                                  {formatText(item.severity)}
                                </span>
                              </td>

                            </tr>

                          )
                        )}

                      </tbody>

                    </table>

                  </div>

                ) : (

                  <div className="empty-state">
                    No staffing coverage changes detected.
                  </div>

                )}

              </div>

            </>

          ) : (

            <div className="empty-state">
              Impact analysis details are unavailable.
            </div>

          )}

          {/* Updated validation */}
          {validation && (

            <div className="impact-section">

              <h3 className="impact-section-title">

                <ShieldCheck size={20} />

                Updated Monthly Validation

              </h3>

              <div className="impact-summary-grid">

                <div className="impact-summary-card">

                  <p>Mandatory Conflicts</p>

                  <h2 className="text-danger">
                    {validation.totalConflicts}
                  </h2>

                </div>

                <div className="impact-summary-card">

                  <p>Shift Overlaps</p>

                  <h2>
                    {validation.shiftOverlapConflicts}
                  </h2>

                </div>

                <div className="impact-summary-card">

                  <p>Preference Warnings</p>

                  <h2 className="text-warning">
                    {validation.totalPreferenceWarnings}
                  </h2>

                </div>

                <div className="impact-summary-card">

                  <p>Validation Status</p>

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

              {!validation.isValid && (
                <div className="edit-warning">

                  <AlertTriangle size={20} />

                  <p>
                    Mandatory conflicts must be resolved
                    before publishing the monthly roster.
                  </p>

                </div>
              )}

            </div>

          )}

        </div>

        {/* Footer */}
        <div className="modal-footer">

          <button
            className="btn btn-primary"
            onClick={onClose}
          >
            <CheckCircle size={17} />
            Done
          </button>

        </div>

      </div>

    </div>
  );
}

export default ImpactAnalysis;
