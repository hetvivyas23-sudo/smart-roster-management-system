
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Network,
  BriefcaseBusiness,
  Workflow,
  ClipboardList,
  Settings,
  CalendarOff,
  CalendarCheck,
  AlertTriangle,
  CalendarRange
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Monthly Roster", path: "/roster", icon: CalendarDays },
  { name: "Conflicts", path: "/conflicts", icon: AlertTriangle },
  { name: "Employees", path: "/employees", icon: Users },
  { name: "Pods", path: "/pods", icon: Network },
  { name: "Brands", path: "/brands", icon: BriefcaseBusiness },
  { name: "Processes", path: "/processes", icon: Workflow },
  { name: "Assignments", path: "/assignments", icon: ClipboardList },
  { name: "Working Rules", path: "/working-rules", icon: Settings },
  { name: "Leaves & Comp Off", path: "/leaves", icon: CalendarOff },
  { name: "Public Holidays", path: "/holidays", icon: CalendarCheck }
];

function Sidebar() {
  return (
    <aside className="sidebar">

      <div className="sidebar-brand">
        <div className="brand-icon">
          <CalendarRange size={26} />
        </div>

        <div>
          <h2>Smart Roster</h2>
          <p>Management System</p>
        </div>
      </div>

      <div className="sidebar-label">
        WORKSPACE
      </div>

      <nav className="sidebar-menu">

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                isActive
                  ? "sidebar-link active"
                  : "sidebar-link"
              }
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}

      </nav>

      <div className="sidebar-footer">
        <div className="manager-avatar">M</div>

        <div>
          <h4>Manager Workspace</h4>
          <p>Roster Administration</p>
        </div>
      </div>

    </aside>
  );
}

export default Sidebar;
