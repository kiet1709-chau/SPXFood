import { useEffect, useCallback, useState } from "react";
import {
  Search,
  Users,
  UserRound,
  Store,
  Bike,
  ShieldCheck,
  Lock,
  Unlock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import api from "@/lib/axios";

const roleOptions = [
  { value: "", label: "Tất cả vai trò" },
  { value: "CUSTOMER", label: "Khách hàng" },
  { value: "RESTAURANT", label: "Nhà hàng" },
  { value: "DRIVER", label: "Tài xế" },
  { value: "ADMIN", label: "Quản trị viên" },
];

const getRoleLabel = (role) => {
  const found = roleOptions.find((item) => item.value === role);
  return found?.label || role;
};

const getRoleIcon = (role) => {
  switch (role) {
    case "CUSTOMER":
      return UserRound;
    case "RESTAURANT":
      return Store;
    case "DRIVER":
      return Bike;
    default:
      return ShieldCheck;
  }
};

const getRoleStyle = (role) => {
  const styles = {
    CUSTOMER: "bg-blue-50 text-blue-700",
    RESTAURANT: "bg-orange-50 text-orange-700",
    DRIVER: "bg-purple-50 text-purple-700",
    ADMIN: "bg-green-50 text-green-700",
  };

  return styles[role] || "bg-gray-100 text-gray-600";
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const AdminUsers = () => {
  const [users, setUsers] = useState([]);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageLimit: 10,
    totalUsers: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  // Lấy danh sách tài khoản từ API
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get("/admin/users", {
        params: {
          page,
          limit: 10,
          search,
          role,
          isActive,
        },
      });

      setUsers(response.data.users || []);

      setPagination(
        response.data.pagination || {
          currentPage: 1,
          pageLimit: 10,
          totalUsers: 0,
          totalPages: 1,
        },
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể tải danh sách tài khoản.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, role, isActive]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Xử lý tìm kiếm
  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  // Lọc theo vai trò
  const handleRoleChange = (value) => {
    setRole(value);
    setPage(1);
  };

  // Lọc theo trạng thái
  const handleStatusChange = (value) => {
    setIsActive(value);
    setPage(1);
  };

  // Làm mới dữ liệu, giữ nguyên bộ lọc
  const handleRefresh = () => {
    fetchUsers();
  };

  // Đặt lại toàn bộ bộ lọc
  const handleResetFilters = () => {
    setSearch("");
    setRole("");
    setIsActive("");
    setPage(1);
  };

  // Kiểm tra có bộ lọc nào đang được sử dụng không
  const hasActiveFilters =
    search.trim() !== "" || role !== "" || isActive !== "";

  // Khóa hoặc mở khóa tài khoản
  const handleToggleStatus = async (user) => {
    const nextStatus = !user.isActive;

    const confirmed = window.confirm(
      nextStatus
        ? `Bạn có chắc muốn mở khóa tài khoản ${user.displayName}?`
        : `Bạn có chắc muốn khóa tài khoản ${user.displayName}?`,
    );

    if (!confirmed) return;

    try {
      setUpdatingId(user._id);

      const response = await api.patch(`/admin/users/${user._id}/status`, {
        isActive: nextStatus,
      });

      toast.success(
        response.data.message || "Cập nhật trạng thái tài khoản thành công.",
      );

      await fetchUsers();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Không thể cập nhật trạng thái tài khoản.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const totalUsers = pagination.totalUsers || 0;
  const totalPages = pagination.totalPages || 1;

  return (
    <div className="space-y-6">
      {/* Tiêu đề */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Quản lý tài khoản
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Theo dõi và quản lý tài khoản người dùng trong hệ thống SPXFood.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Đặt lại bộ lọc */}
          <button
            onClick={handleResetFilters}
            disabled={!hasActiveFilters || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={16} />
            Đặt lại
          </button>

          {/* Làm mới dữ liệu */}
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Làm mới
          </button>
        </div>
      </div>

      {/* Tổng số tài khoản */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Tổng số tài khoản</p>

              <p className="mt-2 text-3xl font-bold text-gray-800">
                {totalUsers}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
              <Users size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Đang hiển thị</p>

              <p className="mt-2 text-3xl font-bold text-gray-800">
                {users.length}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <UserRound size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Tìm kiếm */}
          <div className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 transition-all focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-100">
            <Search size={18} className="shrink-0 text-gray-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Tìm tên, email, số điện thoại..."
              className="min-w-0 flex-1 border-none bg-transparent p-0 text-sm text-gray-700 outline-none ring-0 placeholder:text-gray-400 focus:border-none focus:outline-none focus:ring-0"
            />
          </div>

          {/* Lọc vai trò */}
          <select
            value={role}
            onChange={(e) => handleRoleChange(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-700 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
          >
            {roleOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {/* Lọc trạng thái */}
          <select
            value={isActive}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-700 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Đã khóa</option>
          </select>
        </div>
      </div>

      {/* Bảng tài khoản */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-800">Danh sách tài khoản</h2>

            <p className="mt-1 text-xs text-gray-500">
              Tổng cộng {totalUsers} tài khoản
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Tài khoản</th>
                <th className="px-5 py-4 font-semibold">Số điện thoại</th>
                <th className="px-5 py-4 font-semibold">Vai trò</th>
                <th className="px-5 py-4 font-semibold">Ngày tạo</th>
                <th className="px-5 py-4 font-semibold">Trạng thái</th>
                <th className="px-5 py-4 text-center font-semibold">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    <RefreshCw
                      size={22}
                      className="mx-auto mb-3 animate-spin text-green-600"
                    />
                    Đang tải danh sách tài khoản...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Không tìm thấy tài khoản phù hợp.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const RoleIcon = getRoleIcon(user.role);
                  const isAdmin = user.role === "ADMIN";

                  return (
                    <tr
                      key={user._id}
                      className="transition hover:bg-gray-50/70"
                    >
                      {/* Thông tin tài khoản */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-green-50 font-semibold text-green-700">
                            {user.avatarUrl ? (
                              <img
                                src={user.avatarUrl}
                                alt={user.displayName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              user.displayName?.charAt(0)?.toUpperCase() || "U"
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-56 truncate font-semibold text-gray-800">
                              {user.displayName}
                            </p>

                            <p className="max-w-56 truncate text-xs text-gray-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Số điện thoại */}
                      <td className="px-5 py-4 text-gray-600">
                        {user.phone || "—"}
                      </td>

                      {/* Vai trò */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${getRoleStyle(user.role)}`}
                        >
                          <RoleIcon size={14} />
                          {getRoleLabel(user.role)}
                        </span>
                      </td>

                      {/* Ngày tạo */}
                      <td className="px-5 py-4 text-gray-600">
                        {formatDate(user.createdAt)}
                      </td>

                      {/* Trạng thái */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                            user.isActive
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              user.isActive ? "bg-green-500" : "bg-red-500"
                            }`}
                          />

                          {user.isActive ? "Hoạt động" : "Đã khóa"}
                        </span>
                      </td>

                      {/* Thao tác */}
                      <td className="px-5 py-4 text-center">
                        {isAdmin ? (
                          <span className="text-xs text-gray-400">
                            Không thể thay đổi
                          </span>
                        ) : (
                          <button
                            onClick={() => handleToggleStatus(user)}
                            disabled={updatingId === user._id}
                            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              user.isActive
                                ? "bg-red-50 text-red-600 hover:bg-red-100"
                                : "bg-green-50 text-green-700 hover:bg-green-100"
                            }`}
                          >
                            {user.isActive ? (
                              <Lock size={14} />
                            ) : (
                              <Unlock size={14} />
                            )}

                            {updatingId === user._id
                              ? "Đang xử lý..."
                              : user.isActive
                                ? "Khóa"
                                : "Mở khóa"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Trang {pagination.currentPage} / {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={page <= 1 || loading}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Trước
            </button>

            <button
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={page >= totalPages || loading}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sau
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminUsers;
