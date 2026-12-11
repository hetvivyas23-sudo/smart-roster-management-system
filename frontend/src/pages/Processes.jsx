
import MasterDataTable from "../components/MasterDataTable";

import {
  processService
} from "../services/masterDataService";

export default function Processes() {

  const columns = [
    {
      key: "shortCode",
      label: "Process Code",
      render: record => (
        <span className="status-badge status-info">
          {record.shortCode}
        </span>
      )
    },
    {
      key: "processName",
      label: "Process Name"
    },
    {
      key: "description",
      label: "Description",
      render: record =>
        record.description || "—"
    }
  ];

  const fields = [
    {
      name: "processName",
      label: "Process Name",
      required: true
    },
    {
      name: "shortCode",
      label: "Short Code",
      required: true,
      placeholder: "CS"
    },
    {
      name: "description",
      label: "Description",
      type: "textarea"
    },
    {
      name: "isActive",
      label: "Process Status",
      type: "checkbox"
    }
  ];

  const initialValues = {
    processName: "",
    shortCode: "",
    description: "",
    isActive: true
  };

  const prepareEdit = record => ({
    processName: record.processName,
    shortCode: record.shortCode,
    description: record.description || "",
    isActive: record.isActive !== false
  });

  const prepareData = form => ({
    processName: form.processName.trim(),
    shortCode: form.shortCode.trim().toUpperCase(),
    description: form.description.trim(),
    isActive: form.isActive
  });

  return (
    <MasterDataTable
      title="Process Management"
      description="Configure operational processes handled across client brands."
      singular="Process"
      service={processService}
      columns={columns}
      fields={fields}
      initialValues={initialValues}
      prepareEdit={prepareEdit}
      prepareData={prepareData}
    />
  );
}
