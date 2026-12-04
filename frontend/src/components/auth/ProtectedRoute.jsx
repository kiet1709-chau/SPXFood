import { useAuthStore } from "@/stores/useAuthStore";
import { useEffect } from "react";
import { Link, Navigate, Outlet } from "react-router";

const ProtectedRoute = () => {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const authStatus = useAuthStore((state) => state.authStatus);
  const authError = useAuthStore((state) => state.authError);
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (authStatus === "unknown") {
      initializeAuth();
    }
  }, [authStatus, initializeAuth]);

  if (authStatus === "unknown" || authStatus === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Đang tải trang...
      </div>
    );
  }

  if (authStatus === "anonymous") {
    return <Navigate to="/signin" replace />;
  }

  if (accessToken && user) {
    return <Outlet />;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-sm text-muted-foreground">
        {authError || "Chưa thể xác minh phiên đăng nhập."}
      </p>
      <button
        type="button"
        onClick={initializeAuth}
        className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        Thử lại
      </button>
      <Link to="/signin" className="text-sm font-medium text-primary underline">
        Đến trang đăng nhập
      </Link>
    </div>
  );
};

export default ProtectedRoute;
