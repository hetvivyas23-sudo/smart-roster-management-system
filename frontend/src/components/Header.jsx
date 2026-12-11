
import { useLocation } from "react-router-dom";
import { CalendarDays, UserRound } from "lucide-react";

const pageTitles = {
  "/": "Dashboard",
  "/roster": "Monthly Roster",
  "/conflicts": "Conflict Management",
  "/employees": "Employee Management",
  "/pods": "Pod Management",
  "/brands": "Brand Management",
  "/processes": "Process Management",
  "/assignments": "Employee Assignments",
  "/working-rules": "Working Rules",
  "/leaves": "Leaves & Comp Off",
  "/holidays": "Public Holidays"
};

function Header() {
  const location = useLocation();

  const pageTitle =
    pageTitles[location.pathname] || "Smart Roster";

  const today = new Date().toLocaleDateString(
    "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  );

  return (
    <header className="top-header">

      <div className="header-title">
        <h1>{pageTitle}</h1>
        <p>Smart Roster Management System</p>
      </div>

      <div className="header-actions">

        <div className="header-date">
          <CalendarDays size={18} />
          <span>{today}</span>
        </div>

        <div className="header-profile">

          <div className="profile-avatar">
            <UserRound size={21} />
          </div>

          <div className="profile-info">
            <h4>Manager</h4>
            <p>Administrator</p>
          </div>

        </div>

      </div>

    </header>
  );
}

export default Header;
