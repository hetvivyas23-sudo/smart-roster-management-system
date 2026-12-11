
import { useEffect, useState } from "react";

import MasterDataTable from "../components/MasterDataTable";

import {
  podService,
  employeeService
} from "../services/masterDataService";

export default function Pods() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const data = await employeeService.getAll();

        setEmployees(data);

      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.message
        );
      } finally {
        setLoading(false);
      }
    };

    loadEmployees();
  }, []);

  const columns = [
    {
      key: "podName",
      label: "Pod Name"
    },
    {
      key: "podLead",
      label: "Pod Lead",
      render: record =>
        record.podLead?.name ||
        employees.find(
          employee =>
            employee._id === record.podLead
        )?.name ||
        "Not Assigned"
    }
  ];

  const fields = [
    {
      name: "podName",
      label: "Pod Name",
      required: true,
      placeholder: "Pod Sigma"
    },
    {
      name: "podLead",
      label: "Pod Lead",
      type: "select",
      options: employees
        .filter(employee =>
          employee.role === "Pod Lead" &&
          employee.isActive !== false
        )
        .map(employee => ({
          label: `${employee.name} (${employee.employeeId})`,
          value: employee._id
        }))
    },
    {
      name: "isActive",
      label: "Pod Status",
      type: "checkbox"
    }
  ];

  const initialValues = {
    podName: "",
    podLead: "",
    isActive: true
  };

  const prepareEdit = record => ({
    podName: record.podName,
    podLead: record.podLead?._id ||
      record.podLead || "",
    isActive: record.isActive !== false
  });

  const prepareData = form => ({
    podName: form.podName.trim(),
    podLead: form.podLead || null,
    isActive: form.isActive
  });

  if (loading) {
    return (
      <div className="loading-state">
        Loading pod configuration...
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message">{error}</div>
    );
  }

  return (
    <MasterDataTable
      title="Pod Management"
      description="Manage operational pods and assign pod leads."
      singular="Pod"
      service={podService}
      columns={columns}
      fields={fields}
      initialValues={initialValues}
      prepareEdit={prepareEdit}
      prepareData={prepareData}
    />
  );
}
