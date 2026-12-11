
import { useEffect, useState } from "react";

import MasterDataTable from "../components/MasterDataTable";

import {
  assignmentService,
  employeeService,
  brandService,
  processService
} from "../services/masterDataService";

const getId = item => item?._id || item || "";

export default function Assignments() {
  const [employees, setEmployees] = useState([]);
  const [brands, setBrands] = useState([]);
  const [processes, setProcesses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [employeeData, brandData, processData] =
          await Promise.all([
            employeeService.getAll(),
            brandService.getAll(),
            processService.getAll()
          ]);

        setEmployees(employeeData);
        setBrands(brandData);
        setProcesses(processData);

      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load assignment configuration."
        );
      } finally {
        setLoading(false);
      }
    };

    loadOptions();
  }, []);

  const columns = [
    {
      key: "employeeId",
      label: "Employee ID",
      render: record =>
        record.employee?.employeeId || "—"
    },
    {
      key: "employee",
      label: "Employee Name",
      render: record =>
        record.employee?.name || "—"
    },
    {
      key: "brand",
      label: "Brand",
      render: record => (
        <span className="status-badge status-info">
          {record.brand?.brandName || "—"}
        </span>
      )
    },
    {
      key: "process",
      label: "Process",
      render: record =>
        record.process?.processName || "—"
    }
  ];

  const fields = [
    {
      name: "employee",
      label: "Employee",
      type: "select",
      required: true,
      options: employees.map(item => ({
        label: `${item.employeeId} - ${item.name}${
          item.isActive === false ? " (Inactive)" : ""
        }`,
        value: item._id
      }))
    },
    {
      name: "brand",
      label: "Brand",
      type: "select",
      required: true,
      options: brands.map(item => ({
        label: item.brandName +
          (item.isActive === false ? " (Inactive)" : ""),
        value: item._id
      }))
    },
    {
      name: "process",
      label: "Process",
      type: "select",
      required: true,
      options: processes.map(item => ({
        label: item.processName +
          (item.isActive === false ? " (Inactive)" : ""),
        value: item._id
      }))
    },
    {
      name: "isActive",
      label: "Assignment Status",
      type: "checkbox"
    }
  ];

  const initialValues = {
    employee: "",
    brand: "",
    process: "",
    isActive: true
  };

  const prepareEdit = record => ({
    employee: getId(record.employee),
    brand: getId(record.brand),
    process: getId(record.process),
    isActive: record.isActive !== false
  });

  const prepareData = form => {
    const employee = employees.find(
      item => item._id === form.employee
    );

    const brand = brands.find(
      item => item._id === form.brand
    );

    const process = processes.find(
      item => item._id === form.process
    );

    if (!employee || !brand || !process) {
      throw new Error(
        "Select an employee, brand and process."
      );
    }

    if (
      form.isActive &&
      (
        employee.isActive === false ||
        brand.isActive === false ||
        process.isActive === false
      )
    ) {
      throw new Error(
        "Active assignments require an active employee, brand and process."
      );
    }

    return {
      employee: form.employee,
      brand: form.brand,
      process: form.process,
      isActive: form.isActive
    };
  };

  if (loading) {
    return (
      <div className="loading-state">
        Loading assignment configuration...
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message">
        {error}
      </div>
    );
  }

  return (
    <MasterDataTable
      title="Assignment Management"
      description="Configure employee responsibilities across brands and operational processes."
      singular="Assignment"
      service={assignmentService}
      columns={columns}
      fields={fields}
      initialValues={initialValues}
      prepareEdit={prepareEdit}
      prepareData={prepareData}
    />
  );
}
