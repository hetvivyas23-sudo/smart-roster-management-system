
import MasterDataTable from "../components/MasterDataTable";

import {
  holidayService
} from "../services/masterDataService";

const formatDate = date => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString(
    "en-GB",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    }
  );
};

export default function Holidays() {

  const columns = [
    {
      key: "holidayName",
      label: "Holiday Name",
      render: record => (
        <strong>
          {record.holidayName}
        </strong>
      )
    },
    {
      key: "date",
      label: "Holiday Date",
      render: record =>
        formatDate(record.date)
    },
    {
      key: "day",
      label: "Day",
      render: record =>
        record.date
          ? new Date(record.date).toLocaleDateString(
              "en-GB",
              {
                weekday: "long",
                timeZone: "UTC"
              }
            )
          : "—"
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
      name: "holidayName",
      label: "Holiday Name",
      type: "text",
      required: true,
      placeholder: "Enter holiday name"
    },
    {
      name: "date",
      label: "Holiday Date",
      type: "date",
      required: true
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "Enter holiday description"
    },
    {
      name: "isActive",
      label: "Holiday Status",
      type: "checkbox"
    }
  ];

  const initialValues = {
    holidayName: "",
    date: "",
    description: "",
    isActive: true
  };

  const prepareEdit = record => ({
    holidayName: record.holidayName || "",
    date: record.date?.slice(0, 10) || "",
    description: record.description || "",
    isActive: record.isActive !== false
  });

  const prepareData = form => {
    if (!form.holidayName.trim()) {
      throw new Error(
        "Holiday name is required."
      );
    }

    if (
      !form.date ||
      Number.isNaN(Date.parse(form.date))
    ) {
      throw new Error(
        "Select a valid holiday date."
      );
    }

    return {
      holidayName: form.holidayName.trim(),
      date: form.date,
      description: form.description?.trim() || "",
      isActive: form.isActive
    };
  };

  return (
    <MasterDataTable
      title="Public Holiday Management"
      description="Configure public holidays used by brand and process operating rules."
      singular="Holiday"
      service={holidayService}
      columns={columns}
      fields={fields}
      initialValues={initialValues}
      prepareEdit={prepareEdit}
      prepareData={prepareData}
    />
  );
}
