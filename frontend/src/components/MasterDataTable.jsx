
import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  Save,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import "../styles/masterData.css";

const PAGE_SIZE = 10;

export default function MasterDataTable({
  title,
  description,
  singular,
  service,
  columns,
  fields,
  initialValues,
  prepareData = data => data,
  prepareEdit = data => data
}) {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({});
  const [formError, setFormError] = useState("");

  const loadRecords = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await service.getAll();

      setRecords(data);

      return true;
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load records."
      );

      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [service]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setFormData({ ...initialValues });
    setFormError("");
    setMessage("");
    setModalOpen(true);
  };

  const openEdit = record => {
    setEditing(record);

    setFormData({
      ...initialValues,
      ...prepareEdit(record)
    });

    setFormError("");
    setMessage("");
    setModalOpen(true);
  };

  const updateField = (name, value) => {
    setFormData(previous => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSave = async event => {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      const payload = prepareData(formData);

      if (editing) {
        await service.update(editing._id, payload);
      } else {
        await service.create(payload);
      }

      setModalOpen(false);

      const refreshed = await loadRecords();

      setMessage(
        refreshed
          ? `${singular} ${editing ? "updated" : "added"} successfully.`
          : `${singular} saved. Refresh the table to see changes.`
      );

    } catch (err) {
      setFormError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save record."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async record => {
    if (!window.confirm(
      `Deactivate this ${singular.toLowerCase()}? This may affect roster coverage.`
    )) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await service.remove(record._id);

      const refreshed = await loadRecords();

      setMessage(
        refreshed
          ? `${singular} deactivated successfully. Revalidate affected rosters.`
          : `${singular} deactivated. Refresh the table.`
      );

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredRecords = records.filter(record => {
    const matchesSearch = JSON.stringify(record)
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesStatus =
      !statusFilter ||
      (statusFilter === "active" &&
        record.isActive !== false) ||
      (statusFilter === "inactive" &&
        record.isActive === false);

    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRecords.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;

  const visibleRecords = filteredRecords.slice(
    start,
    start + PAGE_SIZE
  );

  const activeCount = records.filter(
    record => record.isActive !== false
  ).length;

  const renderField = field => {
    const value = formData[field.name];

    if (field.type === "textarea") {
      return (
        <textarea
          className="form-control"
          rows={3}
          value={value ?? ""}
          required={field.required}
          disabled={saving}
          onChange={e =>
            updateField(field.name, e.target.value)
          }
        />
      );
    }

    if (field.type === "select") {
      return (
        <select
          className="form-control"
          value={value ?? ""}
          required={field.required}
          disabled={saving}
          onChange={e =>
            updateField(field.name, e.target.value)
          }
        >
          <option value="">Select {field.label}</option>

          {(field.options || []).map(option => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === "multiselect") {
      return (
        <div className="master-checkbox-grid">

          {(field.options || []).map(option => {

            const selected = Array.isArray(value)
              ? value
              : [];

            return (
              <label
                className="master-checkbox"
                key={option.value}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(option.value)}
                  disabled={saving}
                  onChange={() =>
                    updateField(
                      field.name,
                      selected.includes(option.value)
                        ? selected.filter(
                            item => item !== option.value
                          )
                        : [...selected, option.value]
                    )
                  }
                />

                <span>{option.label}</span>
              </label>
            );
          })}

        </div>
      );
    }

    if (field.type === "checkbox") {
      return (
        <label className="master-checkbox">
          <input
            type="checkbox"
            checked={Boolean(value)}
            disabled={saving}
            onChange={e =>
              updateField(field.name, e.target.checked)
            }
          />
          <span>Active</span>
        </label>
      );
    }

    return (
      <input
        className="form-control"
        type={field.type || "text"}
        value={value ?? ""}
        required={field.required}
        placeholder={field.placeholder || ""}
        min={field.min}
        max={field.max}
        disabled={saving}
        onChange={e =>
          updateField(field.name, e.target.value)
        }
      />
    );
  };

  return (
    <div className="master-page">

      <div className="dashboard-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>

        <button
          className="btn btn-primary"
          onClick={openAdd}
          disabled={saving || loading}
        >
          <Plus size={18} />
          Add {singular}
        </button>
      </div>

      <div className="master-summary-grid">

        <div className="card master-summary-card">
          <p>Total Records</p>
          <h2>{records.length}</h2>
        </div>

        <div className="card master-summary-card">
          <p>Active Records</p>
          <h2 className="master-green">
            {activeCount}
          </h2>
        </div>

        <div className="card master-summary-card">
          <p>Inactive Records</p>
          <h2 className="text-danger">
            {records.length - activeCount}
          </h2>
        </div>

      </div>

      {error && (
        <div className="error-message">{error}</div>
      )}

      {message && (
        <div className="master-success">
          {message}
        </div>
      )}

      <div className="card">

        <div className="master-toolbar">

          <div className="master-search">
            <Search size={18} />

            <input
              className="form-control"
              placeholder={`Search ${title.toLowerCase()}...`}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            value={statusFilter}
            onChange={e =>
              setStatusFilter(e.target.value)
            }
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            className="btn btn-secondary"
            onClick={loadRecords}
            disabled={loading || saving}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>

        {loading ? (
          <div className="loading-state">
            Loading records...
          </div>
        ) : visibleRecords.length === 0 ? (
          <div className="empty-state">
            No matching records found.
          </div>
        ) : (
          <div className="table-container">

            <table className="data-table master-table">

              <thead>
                <tr>

                  {columns.map(column => (
                    <th key={column.key}>
                      {column.label}
                    </th>
                  ))}

                  <th>Status</th>
                  <th>Actions</th>

                </tr>
              </thead>

              <tbody>

                {visibleRecords.map(record => (
                  <tr key={record._id}>

                    {columns.map(column => (
                      <td key={column.key}>
                        {column.render
                          ? column.render(record)
                          : record[column.key] ?? "—"}
                      </td>
                    ))}

                    <td>
                      <span
                        className={`status-badge ${
                          record.isActive === false
                            ? "status-danger"
                            : "status-success"
                        }`}
                      >
                        {record.isActive === false
                          ? "Inactive"
                          : "Active"}
                      </span>
                    </td>

                    <td>
                      <div className="master-actions">

                        <button
                          className="btn btn-secondary"
                          disabled={saving}
                          onClick={() => openEdit(record)}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        {record.isActive !== false && (
                          <button
                            className="master-delete"
                            title="Deactivate"
                            aria-label="Deactivate record"
                            disabled={saving}
                            onClick={() =>
                              handleDeactivate(record)
                            }
                          >
                            <Trash2 size={17} />
                          </button>
                        )}

                      </div>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

        <div className="roster-pagination">

          <p>
            Showing {filteredRecords.length ? start + 1 : 0}
            {" "}to{" "}
            {Math.min(start + PAGE_SIZE, filteredRecords.length)}
            {" "}of {filteredRecords.length} records
          </p>

          <div className="pagination-buttons">

            <button
              className="btn btn-secondary"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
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
              onClick={() => setPage(currentPage + 1)}
            >
              Next
              <ChevronRight size={16} />
            </button>

          </div>

        </div>

      </div>

      {modalOpen && (
        <div className="master-modal-overlay">

          <section
            className="master-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="master-modal-title"
          >

            <div className="master-modal-header">

              <div>
                <h2 id="master-modal-title">
                  {editing ? "Edit" : "Add"} {singular}
                </h2>
                <p>Enter the required details.</p>
              </div>

              <button
                className="btn btn-secondary"
                disabled={saving}
                aria-label="Close"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>

            </div>

            <form onSubmit={handleSave}>

              <div className="master-modal-body">

                {formError && (
                  <div className="error-message">
                    {formError}
                  </div>
                )}

                {fields.map(field => (
                  <div
                    className="form-group"
                    key={field.name}
                  >

                    <label>
                      {field.label}
                      {field.required ? " *" : ""}
                    </label>

                    {renderField(field)}

                  </div>
                ))}

              </div>

              <div className="master-modal-footer">

                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>

              </div>

            </form>

          </section>

        </div>
      )}

    </div>
  );
}
