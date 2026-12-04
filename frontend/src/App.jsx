import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router";
import { Toaster } from "sonner";
import { useAuthStore } from "@/stores/useAuthStore";

// Context giỏ hàng
import { CartProvider } from "./context/CartContext";

// Customer layout components
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

// Các trang khách hàng
import HomePage from "./pages/HomePage";
import RestaurantsPage from "./pages/RestaurantsPage";
import MenuPage from "./pages/MenuPage";
import SearchPage from "./pages/SearchPage";
import CartPage from "./pages/CartPage";
import ProfilePage from "./pages/ProfilePage";

// Tài xế & Theo dõi đơn hàng
import DriverPortal from "./components/DriverPortal";
import CustomerOrderTracker from "./components/CustomerOrderTracker";

// Các trang xác thực
import SignUpPage from "@/pages/SignUpPage";
import SigninPage from "@/pages/SignInPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import UnauthorizedPage from "@/pages/UnauthorizedPage";

// Middleware phân quyền
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import RoleRoute from "@/components/auth/RoleRoute";

// Restaurant
import RestaurantLayout from "@/components/restaurant/RestaurantLayout";
import RestaurantProfilePage from "@/pages/restaurant/RestaurantProfilePage";
import RestaurantMenuPage from "@/pages/restaurant/RestaurantMenuPage";
import RestaurantOrdersPage from "@/pages/restaurant/RestaurantOrdersPage";

// Admin
import AdminLayout from "@/components/admin/AdminLayout";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminRestaurants from "@/pages/admin/AdminRestaurants";
import AdminOrders from "@/pages/admin/AdminOrders";
import AdminDrivers from "@/pages/admin/AdminDrivers";

// Layout riêng cho phân hệ Khách hàng
const CustomerLayout = () => {
  return (
    <div className="foodie-page-bg flex min-h-screen flex-col">
      <div className="relative z-40">
        <Navbar />
      </div>

      <div className="relative z-10 flex-1">
        <Outlet />
      </div>

      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
};

// Trang tạm cho chức năng chưa hoàn thiện
const AdminPlaceholderPage = ({ title }) => {
  return (
    <div className="rounded-2xl border bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
      <p className="mt-2 text-sm text-gray-500">
        Chức năng này đang được xây dựng.
      </p>
    </div>
  );
};

const AuthSessionBootstrap = () => {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return null;
};

function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <AuthSessionBootstrap />
        <Toaster
          position="bottom-right"
          richColors
          closeButton
          duration={4000}
        />

        <Routes>
          {/* CUSTOMER - Các trang công khai */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/restaurants" element={<RestaurantsPage />} />
            <Route path="/restaurants/:id/menu" element={<MenuPage />} />
            <Route path="/search" element={<SearchPage />} />
          </Route>

          {/* Các trang xác thực */}
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/signin" element={<SigninPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route
            path="/reset-password/:token"
            element={<ResetPasswordPage />}
          />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Các trang yêu cầu đăng nhập */}
          <Route element={<ProtectedRoute />}>
            {/* CUSTOMER */}
            <Route element={<RoleRoute allowedRoles={["CUSTOMER"]} />}>
              <Route element={<CustomerLayout />}>
                <Route path="/customer" element={<HomePage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CartPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>

              {/* Theo dõi đơn hàng */}
              <Route path="/track-order" element={<CustomerOrderTracker />} />
            </Route>

            {/* RESTAURANT */}
            <Route element={<RoleRoute allowedRoles={["RESTAURANT"]} />}>
              <Route path="/restaurant" element={<RestaurantLayout />}>
                <Route index element={<RestaurantProfilePage />} />
                <Route path="menu" element={<RestaurantMenuPage />} />
                <Route path="orders" element={<RestaurantOrdersPage />} />
              </Route>
            </Route>

            {/* DRIVER */}
            <Route element={<RoleRoute allowedRoles={["DRIVER"]} />}>
              <Route path="/driver" element={<DriverPortal />} />
            </Route>

            {/* ADMIN */}
            <Route element={<RoleRoute allowedRoles={["ADMIN"]} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="restaurants" element={<AdminRestaurants />} />
                <Route path="drivers" element={<AdminDrivers />} />
                <Route path="orders" element={<AdminOrders />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
