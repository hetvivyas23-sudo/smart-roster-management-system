
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

function Layout() {
  return (
    <div className="app-layout">

      {/* Left sidebar */}
      <Sidebar />

      {/* Main application area */}
      <div className="main-layout">

        {/* Top header */}
        <Header />

        {/* Dynamic page content */}
        <main className="page-content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}

export default Layout;
