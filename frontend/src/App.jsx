
import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard";
import MonthlyRoster from "./pages/MonthlyRoster";
import Conflicts from "./pages/Conflicts";

import Employees from "./pages/Employees";
import Pods from "./pages/Pods";
import Brands from "./pages/Brands";
import Processes from "./pages/Processes";

import Assignments from "./pages/Assignments";
import WorkingRules from "./pages/WorkingRules";

import Leaves from "./pages/Leaves";
import Holidays from "./pages/Holidays";

import "./styles/dashboard.css";
import "./styles/roster.css";
import "./styles/conflicts.css";
import "./styles/masterData.css";

function PageNotFound() {
  return (
    <div className="card">

      <h2 className="card-title">
        Page Not Found
      </h2>

      <div className="empty-state">
        The requested page does not exist.
      </div>

    </div>
  );
}

function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={<Layout />}>

          <Route
            index
            element={<Dashboard />}
          />

          <Route
            path="roster"
            element={<MonthlyRoster />}
          />

          <Route
            path="conflicts"
            element={<Conflicts />}
          />

          <Route
            path="employees"
            element={<Employees />}
          />

          <Route
            path="pods"
            element={<Pods />}
          />

          <Route
            path="brands"
            element={<Brands />}
          />

          <Route
            path="processes"
            element={<Processes />}
          />

          <Route
            path="assignments"
            element={<Assignments />}
          />

          <Route
            path="working-rules"
            element={<WorkingRules />}
          />

          <Route
            path="leaves"
            element={<Leaves />}
          />

          <Route
            path="holidays"
            element={<Holidays />}
          />

          <Route
            path="*"
            element={<PageNotFound />}
          />

        </Route>

      </Routes>

    </BrowserRouter>
  );
}

export default App;
