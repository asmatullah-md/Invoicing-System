import { useContext } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  CreditCard,
  Warehouse,
  BarChart3,
  LogOut,
  UserCircle,
} from "lucide-react";

const Layout = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const navigationMenu = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      roles: ["Admin", "Manager", "Staff", "Accountant"],
    },
    {
      name: "Customers",
      path: "/customers",
      icon: Users,
      roles: ["Admin", "Manager", "Staff", "Accountant"],
    },
    {
      name: "Items Catalog",
      path: "/items",
      icon: Package,
      roles: ["Admin", "Manager", "Staff", "Accountant"],
    },
    {
      name: "Invoices Management",
      path: "/invoice-management",
      icon: FileText,
      roles: ["Admin", "Manager", "Accountant"],
    },
    {
      name: "Invoices",
      path: "/invoices",
      icon: FileText,
      roles: ["Admin", "Manager", "Staff", "Accountant"],
    },
    {
      name: "Payment Ledger",
      path: "/payments",
      icon: CreditCard,
      roles: ["Admin", "Manager", "Accountant"],
    },
    {
      name: "Inventory",
      path: "/inventory",
      icon: Warehouse,
      roles: ["Admin", "Manager", "Staff"],
    },
    {
      name: "Reports & P&L",
      path: "/reports",
      icon: BarChart3,
      roles: ["Admin", "Manager", "Accountant"],
    },
  ];

  const handleLogoutClick = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-canvas select-none">
      {/* 1. Top Announcement Banner Strip */}
      <div className="w-full h-8 bg-espresso flex items-center justify-center px-4">
        <span className="text-[12px] text-pure-paper font-regular tracking-caption-wide uppercase">
          Financial Ledger active session — Multi-Tenant Environment Secured
        </span>
      </div>

      {/* Main Structural Splitting Frame */}
      <div className="flex flex-1 max-w-[1200px] w-full mx-auto px-4 md:px-6 lg:px-8 py-8 gap-8">
        
        {/* 2. Compact Left Sidebar Navigation Column */}
        <aside className="w-[240px] flex flex-col justify-between shrink-0">
          <div className="space-y-8">
            
            {/* 🏢 Platform Identity Header Branding with Static PNG Image */}
            <div className="px-3 flex items-center gap-2.5">
              {/* Clean PNG Image Container Block */}
              <img 
                src="/Logo.png" 
                alt="BillSync Logo" 
                className="w-8 h-8 rounded-lg object-contain shrink-0 shadow-xs bg-white"
                onError={(e) => {
                  // Fallback safety guard in case filename casing mismatch happens during runtime builds
                  e.target.src = "/favicon.png"; 
                }}
              />
              
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold tracking-widest text-driftwood block leading-none mb-1">
                  Workspace Account
                </span>
                <h2 className="text-[20px] font-bold tracking-tight text-espresso leading-none">
                  BillSync<span className="text-amber-signal">.</span>
                </h2>
              </div>
            </div>

            {/* Nav Links Stack Filtered dynamically by User Role */}
            <nav className="space-y-1">
              {navigationMenu.map((item) => {
                if (!item.roles.includes(user?.role)) return null;
                const isActive = location.pathname.startsWith(item.path);

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 h-10 px-3 rounded-[8px] text-[14px] font-medium-ledger tracking-body-tight transition-all duration-150 ${
                      isActive 
                        ? "bg-linen-border text-espresso font-semibold-ledger" 
                        : "text-bark hover:bg-linen-border/40 hover:text-espresso"
                    }`}
                  >
                    <item.icon className={`w-4 h-4 shrink-0 ${isActive ? "text-espresso" : "text-driftwood"}`} strokeWidth={1.75} />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* 3. Operator Details Profile Section Bottom */}
          <div className="pt-4 border-t border-linen-border px-3 space-y-4">
            <div className="flex items-center gap-3">
              <UserCircle className="w-8 h-8 text-driftwood shrink-0" strokeWidth={1.5} />
              <div className="min-w-0 truncate">
                <span className="block text-[14px] font-semibold-ledger text-espresso truncate leading-tight">
                  {user?.name || "System Operator"}
                </span>
                {/* Honey Wash Tag for User Role badge */}
                <span className="inline-block px-1.5 py-0.5 mt-1 bg-honey-wash text-espresso text-[11px] font-medium-ledger rounded-[4px] tracking-caption-wide uppercase">
                  {user?.role}
                </span>
              </div>
            </div>

            <button
              onClick={handleLogoutClick}
              className="w-full h-9 border border-linen-border text-espresso text-[13px] font-medium-ledger rounded-[8px] flex items-center justify-center gap-2 hover:bg-terracotta hover:border-terracotta hover:text-pure-paper transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={2} />
              Terminate Session
            </button>
          </div>
        </aside>

        {/* 4. Right Content Stage Canvas Panel */}
        <main className="flex-1 min-w-0 bg-pure-paper border border-linen-border rounded-[8px] p-8 shadow-ledger-sm overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;