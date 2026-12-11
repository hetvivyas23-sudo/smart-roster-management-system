
import { useEffect, useState } from "react";

import MasterDataTable from "../components/MasterDataTable";

import {
  workingRuleService,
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

export default function WorkingRules() {
  const [brands, setBrands] = useState([]);
  const [processes, setProcesses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [brandData, processData] =
          await Promise.all([
            brandService.getAll(),
            processService.getAll()
          ]);

        setBrands(brandData);
        setProcesses(processData);

      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load working rule configuration."
        );
      } finally {
        setLoading(false);
      }
    };

    loadOptions();
  }, []);

  const columns = [
    {
      key: "brand",
      label: "Brand",
      render: record => (
        <strong>
          {record.brand?.brandName || "—"}
        </strong>
      )
    },
    {
      key: "process",
      label: "Process",
      render: record =>
        record.process?.processName || "—"
    },
    {
      key: "workingDays",
      label: "Working Days",
      render: record => {
        const workingDays = record.workingDays || [];

        return workingDays.length === 7
          ? "All 7 Days"
          : workingDays
              .map(day => day.slice(0, 3))
              .join(", ") || "None";
      }
    },
    {
      key: "worksOnPublicHolidays",
      label: "Public Holidays",
      render: record => (
        <span className={`status-badge ${
          record.worksOnPublicHolidays
            ? "status-success"
            : "status-neutral"
        }`}>
          {record.worksOnPublicHolidays
            ? "Working"
            : "Closed"}
        </span>
      )
    },
    {
      key: "minimumStaff",
      label: "Min. Staff"
    },
    {
      key: "dailyMinimumStaff",
      label: "Daily Overrides",
      render: record => {
        const overrides = Object.entries(
          record.dailyMinimumStaff || {}
        );

        return overrides.length ? (
          <div>
            {overrides.map(([day, count]) => (
              <div key={day}>
                {day.slice(0, 3)}: {count}
              </div>
            ))}
          </div>
        ) : "Default";
      }
    },
    {
      key: "shift",
      label: "Shift Timing",
      render: record =>
        `${record.shiftStart || "09:00"} - ${
          record.shiftEnd || "18:00"
        }`
    },
    {
      key: "allowParallelWork",
      label: "Parallel Work",
      render: record => (
        <span className={`status-badge ${
          record.allowParallelWork !== false
            ? "status-success"
            : "status-warning"
        }`}>
          {record.allowParallelWork !== false
            ? "Allowed"
            : "Not Allowed"}
        </span>
      )
    }
  ];

  const fields = [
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
      name: "workingDays",
      label: "Operating Days",
      type: "multiselect",
      options: dayOptions
    },
    {
      name: "worksOnPublicHolidays",
      label: "Operate on Public Holidays",
      type: "select",
      required: true,
      options: [
        { label: "Yes - Working", value: "true" },
        { label: "No - Closed", value: "false" }
      ]
    },
    {
      name: "minimumStaff",
      label: "Default Minimum Staff",
      type: "number",
      required: true,
      min: 1
    },

    ...days.map(day => ({
      name: `minimum_${day}`,
      label: `${day} Minimum Staff`,
      type: "number",
      min: 1,
      placeholder: "Leave blank to use default"
    })),

    {
      name: "shiftStart",
      label: "Shift Start Time",
      type: "time",
      required: true
    },
    {
      name: "shiftEnd",
      label: "Shift End Time",
      type: "time",
      required: true
    },
    {
      name: "allowParallelWork",
      label: "Allow Parallel Working",
      type: "select",
      required: true,
      options: [
        { label: "Yes - Allowed", value: "true" },
        { label: "No - Not Allowed", value: "false" }
      ]
    },
    {
      name: "isActive",
      label: "Working Rule Status",
      type: "checkbox"
    }
  ];

  const initialValues = {
    brand: "",
    process: "",
    workingDays: [...days],
    worksOnPublicHolidays: "false",
    minimumStaff: 1,

    minimum_Monday: "",
    minimum_Tuesday: "",
    minimum_Wednesday: "",
    minimum_Thursday: "",
    minimum_Friday: "",
    minimum_Saturday: "",
    minimum_Sunday: "",

    shiftStart: "09:00",
    shiftEnd: "18:00",
    allowParallelWork: "true",
    isActive: true
  };

  const prepareEdit = record => {
    const dailyValues = {};

    days.forEach(day => {
      dailyValues[`minimum_${day}`] =
        record.dailyMinimumStaff?.[day] ?? "";
    });

    return {
      brand: getId(record.brand),
      process: getId(record.process),

      workingDays: record.workingDays || [],

      worksOnPublicHolidays: String(
        record.worksOnPublicHolidays === true
      ),

      minimumStaff: record.minimumStaff ?? 1,

      ...dailyValues,

      shiftStart: record.shiftStart || "09:00",
      shiftEnd: record.shiftEnd || "18:00",

      allowParallelWork: String(
        record.allowParallelWork !== false
      ),

      isActive: record.isActive !== false
    };
  };

  const prepareData = form => {
    const brand = brands.find(
      item => item._id === form.brand
    );

    const process = processes.find(
      item => item._id === form.process
    );

    if (!brand || !process) {
      throw new Error(
        "Select a valid brand and process."
      );
    }

    if (
      form.isActive &&
      (
        brand.isActive === false ||
        process.isActive === false
      )
    ) {
      throw new Error(
        "Select an active brand and process."
      );
    }

    if (!form.workingDays?.length) {
      throw new Error(
        "Select at least one operating day."
      );
    }

    const minimumStaff = Number(form.minimumStaff);

    if (
      !Number.isInteger(minimumStaff) ||
      minimumStaff < 1
    ) {
      throw new Error(
        "Minimum staff must be a positive whole number."
      );
    }

    if (
      !form.shiftStart ||
      !form.shiftEnd ||
      form.shiftStart === form.shiftEnd
    ) {
      throw new Error(
        "Enter different shift start and end times."
      );
    }

    const dailyMinimumStaff = {};

    days.forEach(day => {
      const value = form[`minimum_${day}`];

      if (
        value !== "" &&
        value !== undefined &&
        value !== null
      ) {
        const count = Number(value);

        if (
          !Number.isInteger(count) ||
          count < 1
        ) {
          throw new Error(
            `${day} minimum staff must be a positive whole number.`
          );
        }

        if (form.workingDays.includes(day)) {
          dailyMinimumStaff[day] = count;
        }
      }
    });

    return {
      brand: form.brand,
      process: form.process,
      workingDays: form.workingDays,

      worksOnPublicHolidays:
        form.worksOnPublicHolidays === "true",

      minimumStaff,
      dailyMinimumStaff,

      shiftStart: form.shiftStart,
      shiftEnd: form.shiftEnd,

      allowParallelWork:
        form.allowParallelWork === "true",

      isActive: form.isActive
    };
  };

  if (loading) {
    return (
      <div className="loading-state">
        Loading working rule configuration...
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
      title="Working Rules"
      description="Configure operating days, public holidays, staffing requirements and shift compatibility for each brand and process."
      singular="Working Rule"
      service={workingRuleService}
      columns={columns}
      fields={fields}
      initialValues={initialValues}
      prepareEdit={prepareEdit}
      prepareData={prepareData}
    />
  );
}
