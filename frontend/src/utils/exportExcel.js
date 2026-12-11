import writeXlsxFile from "write-excel-file/browser";

const formatDate = date => {
  if (!date) return "";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });
};

const headerCell = value => ({
  value,
  type: String,
  fontWeight: "bold",
  backgroundColor: "#14233C",
  color: "#FFFFFF",
  align: "center",
  wrap: true
});

const textCell = value => ({
  value: String(value ?? ""),
  type: String,
  wrap: true
});

const statusCell = status => {
  const colors = {
    Working: {
      backgroundColor: "#DCFCE7",
      color: "#166534"
    },
    "Weekly Off": {
      backgroundColor: "#E2E8F0",
      color: "#475569"
    },
    "Public Holiday": {
      backgroundColor: "#DBEAFE",
      color: "#1D4ED8"
    },
    "Planned Leave": {
      backgroundColor: "#FEF3C7",
      color: "#92400E"
    },
    "Comp Off": {
      backgroundColor: "#F3E8FF",
      color: "#7E22CE"
    },
    Unavailable: {
      backgroundColor: "#FEE2E2",
      color: "#B91C1C"
    }
  };

  return {
    value: status || "",
    type: String,
    fontWeight: "bold",
    align: "center",
    ...(colors[status] || {})
  };
};

export async function exportRosterToExcel(
  rosters,
  month,
  year
) {
  if (!Array.isArray(rosters) || rosters.length === 0) {
    throw new Error("No roster records available.");
  }

  const monthName = new Date(
    Date.UTC(Number(year), Number(month) - 1, 1)
  ).toLocaleDateString("en-GB", {
    month: "long",
    timeZone: "UTC"
  });

  const fileName = `Roster_${monthName}_${year}.xlsx`;

  const headers = [
    "Date",
    "Employee ID",
    "Employee Name",
    "Pod",
    "Status",
    "Brands",
    "Processes",
    "Brand / Process Assignments",
    "Publication Status",
    "Source",
    "Remarks"
  ];

  const rows = rosters.map(roster => {
    const assignments = roster.assignments || [];

    const brands = [
      ...new Set(
        assignments
          .map(item => item.brand?.brandName)
          .filter(Boolean)
      )
    ].join(", ");

    const processes = [
      ...new Set(
        assignments
          .map(item => item.process?.processName)
          .filter(Boolean)
      )
    ].join(", ");

    const assignmentDetails = assignments
      .map(item =>
        [
          item.brand?.brandName,
          item.process?.processName
        ]
          .filter(Boolean)
          .join(" - ")
      )
      .filter(Boolean)
      .join("\n");

    return [
      textCell(formatDate(roster.date)),
      textCell(roster.employee?.employeeId),
      textCell(roster.employee?.name),
      textCell(roster.employee?.pod?.podName),
      statusCell(roster.status),
      textCell(brands),
      textCell(processes),
      textCell(assignmentDetails),
      textCell(roster.publicationStatus || "Draft"),
      textCell(
        roster.isManuallyEdited
          ? "Manual"
          : "Automatic"
      ),
      textCell(roster.remarks)
    ];
  });

  const data = [
    headers.map(headerCell),
    ...rows
  ];

  const columns = [
    { width: 18 },
    { width: 16 },
    { width: 24 },
    { width: 20 },
    { width: 20 },
    { width: 30 },
    { width: 35 },
    { width: 55 },
    { width: 22 },
    { width: 16 },
    { width: 45 }
  ];

  // Generate Excel without automatic download
  const result = await writeXlsxFile(data, {
    columns,
    sheet: "Monthly Roster",
    stickyRowsCount: 1
  });

  // Support versions returning a workbook object
  const blob =
    typeof result?.toBlob === "function"
      ? await result.toBlob()
      : result;

  if (!(blob instanceof Blob) || blob.size === 0) {
    throw new Error(
      "Excel generation did not return a valid file."
    );
  }

  // Create explicit browser download
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  link.style.display = "none";

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10000);
}