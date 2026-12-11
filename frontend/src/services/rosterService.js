
import api from "./api";

// Get monthly roster with filters
export const getRosters = async (filters = {}) => {
  const response = await api.get("/rosters", {
    params: filters
  });

  return response.data;
};

// Generate monthly roster
export const generateRoster = async (month, year) => {
  const response = await api.post("/rosters/generate", {
    month,
    year
  });

  return response.data;
};

// Validate monthly roster
export const validateRoster = async (month, year) => {
  const response = await api.get("/rosters/validate", {
    params: { month, year }
  });

  return response.data;
};

// Get individual roster record
export const getRosterById = async (id) => {
  const response = await api.get(`/rosters/${id}`);

  return response.data;
};

// Create roster record
export const createRoster = async (data) => {
  const response = await api.post("/rosters", data);

  return response.data;
};

// Manually update roster
export const updateRoster = async (id, data) => {
  const response = await api.put(`/rosters/${id}`, data);

  return response.data;
};

// Suggest replacement employees
export const suggestReplacements = async (
  date,
  brand,
  process
) => {
  const response = await api.get(
    "/rosters/suggest-replacements",
    {
      params: { date, brand, process }
    }
  );

  return response.data;
};

// Publish monthly roster
export const publishRoster = async (month, year) => {
  const response = await api.post("/rosters/publish", {
    month,
    year
  });

  return response.data;
};

// Unpublish monthly roster
export const unpublishRoster = async (month, year) => {
  const response = await api.post("/rosters/unpublish", {
    month,
    year
  });

  return response.data;
};

// Get publication status
export const getPublicationStatus = async (
  month,
  year
) => {
  const response = await api.get(
    "/rosters/publication-status",
    {
      params: { month, year }
    }
  );

  return response.data;
};
