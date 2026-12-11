import { useEffect, useState } from "react";

import MasterDataTable from "../components/MasterDataTable";

import {
  employeeService,
  podService,
  brandService,
  processService
} from "../services/masterDataService";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const dayOptions = days.map(day => ({
  label: day,
  value: day
}));

const getId = item => item?._id || item || "";

export default function Employees() {

  const [pods, setPods] = useState([]);
  const [brands, setBrands] = useState([]);
  const [processes, setProcesses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    const loadOptions = async () => {

      try {

        const [podData, brandData, processData] =
          await Promise.all([
            podService.getAll(),
            brandService.getAll(),
            processService.getAll()
          ]);

        setPods(podData);
        setBrands(brandData);
        setProcesses(processData);

      } catch (err) {

        setError(
          err.response?.data?.message ||
          err.message
        );

      } finally {

        setLoading(false);
      }
    };

    loadOptions();

  }, []);

  // Employee table columns

  const columns = [
    {
      key: "employeeId",
      label: "Employee ID"
    },
    {
      key: "name",
      label: "Employee Name"
    },
    {
      key: "email",
      label: "Email"
    },
    {
      key: "role",
      label: "Role",
      render: record => (
        <span className={`status-badge ${
          record.role === "Pod Lead"
            ? "status-info"
            : "status-neutral"
        }`}>
          {record.role}
        </span>
      )
    },
    {
      key: "pod",
      label: "Pod",
      render: record =>
        record.pod?.podName || "Not Assigned"
    },

    // Weekly off mode column

    {
      key: "weeklyOffMode",
      label: "Weekly Off Mode",
      render: record => (
        <span className={`status-badge ${
          record.weeklyOffMode === "Flexible"
            ? "status-success"
            : "status-info"
        }`}>
          {record.weeklyOffMode || "Fixed"}
        </span>
      )
    },

    // Weekly off days column

    {
      key: "weeklyOff",
      label: "Weekly Off",
      render: record =>
        record.weeklyOffMode === "Flexible"
          ? "Automatically Allocated"
          : record.weeklyOff?.join(", ") || "None"
    }
  ];

  // Employee form fields

  const fields = [
    {
      name: "employeeId",
      label: "Employee ID",
      required: true,
      placeholder: "EMP036"
    },
    {
      name: "name",
      label: "Employee Name",
      required: true
    },
    {
      name: "email",
      label: "Email",
      type: "email",
      required: true
    },
    {
      name: "role",
      label: "Role",
      type: "select",
      required: true,
      options: [
        {
          label: "Employee",
          value: "Employee"
        },
        {
          label: "Pod Lead",
          value: "Pod Lead"
        }
      ]
    },
    {
      name: "pod",
      label: "Pod",
      type: "select",
      options: pods.map(item => ({
        label: item.podName +
          (item.isActive === false
            ? " (Inactive)"
            : ""),
        value: item._id
      }))
    },

    // New weekly off mode dropdown

    {
      name: "weeklyOffMode",
      label: "Weekly Off Mode",
      type: "select",
      required: true,
      options: [
        {
          label: "Fixed - Mandatory Days",
          value: "Fixed"
        },
        {
          label: "Flexible - Automatic Allocation",
          value: "Flexible"
        }
      ]
    },
    {
      name: "weeklyOff",
      label: "Mandatory Weekly Off (Fixed Mode Only)",
      type: "multiselect",
      options: dayOptions
    },

    // Employee preferences

    {
      name: "preferredDaysOff",
      label: "Preferred Days Off",
      type: "multiselect",
      options: dayOptions
    },
    {
      name: "preferredWorkingDays",
      label: "Preferred Working Days",
      type: "multiselect",
      options: dayOptions
    },
    {
      name: "preferredShiftStart",
      label: "Preferred Shift Start",
      type: "time"
    },
    {
      name: "preferredShiftEnd",
      label: "Preferred Shift End",
      type: "time"
    },
    {
      name: "preferredBrands",
      label: "Preferred Brands",
      type: "multiselect",
      options: brands.map(item => ({
        label: item.brandName,
        value: item._id
      }))
    },
    {
      name: "preferredProcesses",
      label: "Preferred Processes",
      type: "multiselect",
      options: processes.map(item => ({
        label: item.processName,
        value: item._id
      }))
    },
    {
      name: "isActive",
      label: "Employee Status",
      type: "checkbox"
    }
  ];

  // Default form values

  const initialValues = {

    employeeId: "",
    name: "",
    email: "",
    role: "Employee",
    pod: "",

    weeklyOffMode: "Fixed",
    weeklyOff: ["Sunday"],

    preferredDaysOff: [],
    preferredWorkingDays: [],
    preferredShiftStart: "",
    preferredShiftEnd: "",
    preferredBrands: [],
    preferredProcesses: [],

    isActive: true
  };

  // Prepare existing employee for editing

  const prepareEdit = record => ({

    employeeId: record.employeeId,
    name: record.name,
    email: record.email,
    role: record.role,

    pod: getId(record.pod),

    weeklyOffMode:
      record.weeklyOffMode || "Fixed",

    weeklyOff:
      record.weeklyOffMode === "Flexible"
        ? []
        : record.weeklyOff || [],

    preferredDaysOff:
      record.preferences?.preferredDaysOff || [],

    preferredWorkingDays:
      record.preferences?.preferredWorkingDays || [],

    preferredShiftStart:
      record.preferences?.preferredShiftStart || "",

    preferredShiftEnd:
      record.preferences?.preferredShiftEnd || "",

    preferredBrands:
      (record.preferences?.preferredBrands || [])
        .map(getId),

    preferredProcesses:
      (record.preferences?.preferredProcesses || [])
        .map(getId),

    isActive: record.isActive !== false
  });

  // Validate and prepare data before saving

  const prepareData = form => {

    const weeklyOffMode =
      form.weeklyOffMode || "Fixed";

    if (
      !["Fixed", "Flexible"].includes(weeklyOffMode)
    ) {
      throw new Error(
        "Select a valid weekly off mode."
      );
    }

    // Fixed mode requires mandatory off days

    if (
      weeklyOffMode === "Fixed" &&
      !form.weeklyOff?.length
    ) {
      throw new Error(
        "Select at least one mandatory weekly off day for Fixed mode."
      );
    }

    // Flexible mode clears mandatory weekly off days

    const weeklyOff =
      weeklyOffMode === "Flexible"
        ? []
        : [...new Set(form.weeklyOff || [])];

    // Validate preferred shift timings

    if (
      Boolean(form.preferredShiftStart) !==
      Boolean(form.preferredShiftEnd)
    ) {
      throw new Error(
        "Enter both preferred shift start and end times."
      );
    }

    if (
      form.preferredShiftStart &&
      form.preferredShiftStart === form.preferredShiftEnd
    ) {
      throw new Error(
        "Preferred shift start and end must be different."
      );
    }

    // Validate selected pod

    const selectedPod = pods.find(
      item => item._id === form.pod
    );

    if (selectedPod?.isActive === false) {
      throw new Error("Select an active pod.");
    }

    // Return employee data

    return {

      employeeId: form.employeeId.trim(),
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,

      pod: form.pod || null,

      weeklyOffMode,
      weeklyOff,

      isActive: form.isActive,

      preferences: {

        preferredDaysOff:
          form.preferredDaysOff || [],

        preferredWorkingDays:
          form.preferredWorkingDays || [],

        preferredShiftStart:
          form.preferredShiftStart || "",

        preferredShiftEnd:
          form.preferredShiftEnd || "",

        preferredBrands:
          form.preferredBrands || [],

        preferredProcesses:
          form.preferredProcesses || []
      }
    };
  };

  if (loading) {

    return (
      <div className="loading-state">
        Loading employee configuration...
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

      title="Employee Management"

      description="Manage employees, pod membership, fixed or flexible weekly offs and scheduling preferences."

      singular="Employee"

      service={employeeService}

      columns={columns}

      fields={fields}

      initialValues={initialValues}

      prepareEdit={prepareEdit}

      prepareData={prepareData}

    />
  );
}