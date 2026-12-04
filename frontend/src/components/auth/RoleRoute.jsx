import { Navigate, Outlet } from "react-router";
import { useAuthStore } from "@/stores/useAuthStore";
import { normalizeRole } from "@/lib/roles";

const RoleRoute = ({ allowedRoles = [] }) => {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const authStatus = useAuthStore((state) => state.authStatus);

  if (authStatus === "unknown" || authStatus === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Đang tải trang...
      </div>
    );
  }

  if (authStatus === "anonymous" || !accessToken) {
    return <Navigate to="/signin" replace />;
  }

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  if (!allowedRoles.includes(normalizeRole(user.role))) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

export default RoleRoute;
