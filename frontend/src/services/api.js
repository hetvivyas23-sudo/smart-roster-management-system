
import axios from "axios";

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

export default api;
