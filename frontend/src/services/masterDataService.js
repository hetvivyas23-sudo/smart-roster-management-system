
import api from "./api";

// Create reusable CRUD functions
const createService = (endpoint) => ({
  getAll: async (filters = {}) => {
    const response = await api.get(endpoint, {
      params: filters
    });

    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(
      `${endpoint}/${id}`
    );

    return response.data;
  },

  create: async (data) => {
    const response = await api.post(endpoint, data);

    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(
      `${endpoint}/${id}`,
      data
    );

    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(
      `${endpoint}/${id}`
    );

    return response.data;
  }
});

// Employee management
export const employeeService =
  createService("/employees");

// Pod management
export const podService =
  createService("/pods");

// Brand management
export const brandService =
  createService("/brands");

// Process management
export const processService =
  createService("/processes");

// Assignment management
export const assignmentService =
  createService("/assignments");

// Working rule management
export const workingRuleService =
  createService("/working-rules");

// Leave management
export const leaveService =
  createService("/leaves");

// Holiday management
export const holidayService =
  createService("/holidays");
