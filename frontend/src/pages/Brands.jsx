
import MasterDataTable from "../components/MasterDataTable";

import {
  brandService
} from "../services/masterDataService";

export default function Brands() {

  const columns = [
    {
      key: "brandName",
      label: "Brand Name"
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
      name: "brandName",
      label: "Brand Name",
      required: true,
      placeholder: "Enter brand name"
    },
    {
      name: "description",
      label: "Description",
      type: "textarea"
    },
    {
      name: "isActive",
      label: "Brand Status",
      type: "checkbox"
    }
  ];

  const initialValues = {
    brandName: "",
    description: "",
    isActive: true
  };

  const prepareEdit = record => ({
    brandName: record.brandName,
    description: record.description || "",
    isActive: record.isActive !== false
  });

  const prepareData = form => ({
    brandName: form.brandName.trim(),
    description: form.description.trim(),
    isActive: form.isActive
  });

  return (
    <MasterDataTable
      title="Brand Management"
      description="Manage client brands and their operational availability."
      singular="Brand"
      service={brandService}
      columns={columns}
      fields={fields}
      initialValues={initialValues}
      prepareEdit={prepareEdit}
      prepareData={prepareData}
    />
  );
}
