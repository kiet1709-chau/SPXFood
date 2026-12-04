import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  Store,
  UtensilsCrossed,
  ClipboardList,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";

const navItems = [
  {
    to: "/restaurant",
    end: true,
    label: "Hồ sơ nhà hàng",
    icon: Store,
  },
  {
    to: "/restaurant/menu",
    label: "Thực đơn & Danh mục",
    icon: UtensilsCrossed,
  },
  {
    to: "/restaurant/orders",
    label: "Quản lý đơn hàng",
    icon: ClipboardList,
  },
];

const pageTitles = {
  "/restaurant": "Hồ sơ & Cài đặt nhà hàng",
  "/restaurant/menu": "Quản lý Thực đơn & Danh mục món",
  "/restaurant/orders": "Tiếp nhận & Xử lý đơn hàng",
};

const RestaurantLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);

  const pageTitle = pageTitles[location.pathname] || "Kênh Người Bán - SPXFood";

  const handleLogout = async () => {
    try {
      await signOut();
    } finally {
      navigate("/signin", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-gray-200 bg-white transition-all duration-300 ${
          collapsed ? "w-20" : "w-64"
        } ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between border-b border-gray-100 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-600 font-bold text-white">
              S
            </div>
            {!collapsed && (
              <div className="truncate">
                <p className="text-base font-bold text-gray-800">SPXFood</p>
                <p className="text-xs font-medium text-green-600">Kênh Nhà Hàng</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-green-600 text-white shadow-sm"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`
                }
              >
                <Icon size={20} className="shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer Sidebar */}
        <div className="border-t border-gray-100 p-3 space-y-1">
          <button
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-gray-500 hover:bg-gray-100 lg:flex"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {!collapsed && <span>Thu gọn menu</span>}
          </button>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <LogOut size={20} className="shrink-0" />
            {!collapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`min-h-screen transition-all duration-300 ${
          collapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-100 bg-white px-4 shadow-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
            >
              <Menu size={22} />
            </button>
            <div>
              <h1 className="text-base font-bold text-gray-800 sm:text-lg">
                {pageTitle}
              </h1>
              <p className="hidden text-xs text-gray-400 sm:block">
                Quản lý vận hành cửa hàng của bạn
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-600 text-sm font-semibold text-white">
              {user?.displayName?.charAt(0)?.toUpperCase() || "R"}
            </div>
            <div className="hidden sm:block">
              <p className="max-w-36 truncate text-sm font-semibold text-gray-800">
                {user?.displayName || "Chủ nhà hàng"}
              </p>
              <p className="text-xs text-gray-400">Đối tác nhà hàng</p>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default RestaurantLayout;