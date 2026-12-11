import axios from "axios";
import { requestManagerPassword } from "../utils/managerPassword";

// Backend API configuration
const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api",

  headers: {
    "Content-Type": "application/json"
  },

  timeout: 60000
});

// Manager password stored temporarily in memory
let managerPassword = "";

// Request interceptor
api.interceptors.request.use(
  async (config) => {
    const method = (config.method || "get").toLowerCase();

    const protectedMethods = [
      "post",
      "put",
      "patch",
      "delete"
    ];

    if (protectedMethods.includes(method)) {
      if (!managerPassword) {

        // Open custom manager authorization dialog
        const password = await requestManagerPassword();

        if (!password) {
          throw new Error("Manager authorization cancelled.");
        }

        managerPassword = password;
      }

      config.headers["X-Manager-Password"] = managerPassword;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.response?.status === 401) {
      managerPassword = "";

      window.alert(
        "Incorrect manager password. Please try again."
      );
    }

    return Promise.reject(error);
  }
);

export default api;