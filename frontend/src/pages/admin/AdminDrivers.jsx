import { useCallback, useEffect, useState } from "react";
import {
  Bike,
  Search,
  Users,
  UserCheck,
  UserX,
  Eye,
  Lock,
  Unlock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  Mail,
  Phone,
  CalendarDays,
  MapPin,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";

const PAGE_LIMIT = 10;

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const getErrorMessage = (error) =>
  error.response?.data?.message || "Đã xảy ra lỗi. Vui lòng thử lại.";

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {value == null ? "—" : value.toLocaleString("vi-VN")}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function DriverStatusBadge({ status }) {
  const isActive = status === "ONLINE" || status === "BUSY";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
        isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"
      }`}
    >
      {isActive ? "Đang hoạt động" : "Ngoại tuyến"}
    </span>
  );
}

function DriverDetailModal({ driver, onClose }) {
  if (!driver) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Chi tiết tài xế</h2>
            <p className="mt-1 text-sm text-gray-500">
              Thông tin tài khoản tài xế
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-col items-center gap-3 rounded-xl bg-green-50/70 p-5">
            {driver.avatarUrl ? (
              <img
                src={driver.avatarUrl}
                alt={driver.displayName}
                className="h-20 w-20 rounded-full border-4 border-white object-cover shadow-sm"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-2xl font-bold text-green-700">
                {driver.displayName?.charAt(0)?.toUpperCase() || "T"}
              </div>
            )}

            <div className="text-center">
              <h3 className="text-lg font-bold text-gray-900">
                {driver.displayName || "Chưa cập nhật"}
              </h3>
              <p className="mt-1 text-sm text-gray-500">Tài xế</p>
              <div className="mt-2">
                <DriverStatusBadge status={driver.driverStatus} />
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-100 p-4">
              <div className="flex items-center gap-2 text-gray-400">
                <Mail size={17} />
                <span className="text-xs font-medium">Email</span>
              </div>
              <p className="mt-2 break-all text-sm font-medium text-gray-800">
                {driver.email || "—"}
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <div className="flex items-center gap-2 text-gray-400">
                <Phone size={17} />
                <span className="text-xs font-medium">Số điện thoại</span>
              </div>
              <p className="mt-2 text-sm font-medium text-gray-800">
                {driver.phone || "—"}
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <div className="flex items-center gap-2 text-gray-400">
                <MapPin size={17} />
                <span className="text-xs font-medium">Địa chỉ</span>
              </div>
              <p className="mt-2 text-sm font-medium text-gray-800">
                {driver.address || "Chưa cập nhật"}
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <div className="flex items-center gap-2 text-gray-400">
                <CalendarDays size={17} />
                <span className="text-xs font-medium">Ngày tham gia</span>
              </div>
              <p className="mt-2 text-sm font-medium text-gray-800">
                {formatDate(driver.createdAt)}
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 p-4 sm:col-span-2">
              <div className="flex items-center gap-2 text-gray-400">
                <Package size={17} />
                <span className="text-xs font-medium">Đơn đã giao</span>
              </div>
              <p className="mt-2 text-xl font-bold text-green-700">
                {driver.deliveredOrders ?? 0}
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <p className="text-xs font-medium text-gray-400">Trạng thái tài xế</p>
              <p className="mt-2 text-sm font-bold text-gray-800">
                {driver.driverStatus === "ONLINE" || driver.driverStatus === "BUSY"
                  ? "Đang hoạt động"
                  : "Ngoại tuyến"}
              </p>
            </div>
            <div className="rounded-xl border border-gray-100 p-4">
              <p className="text-xs font-medium text-gray-400">Đơn chưa hoàn thành</p>
              <p className="mt-2 text-xl font-bold text-blue-700">
                {driver.activeAssignmentCount ?? 0}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-gray-100 p-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-200"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDrivers() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalDrivers: 0,
  });

  const [statistics, setStatistics] = useState(null);

  const [selectedDriver, setSelectedDriver] = useState(null);

  const fetchDrivers = useCallback(async () => {
    setLoading(true);

    try {
      const params = {
        page,
        limit: PAGE_LIMIT,
        search: search.trim(),
        isActive,
      };

      const response = await api.get("/admin/drivers", { params });
      const result = response.data;

      setDrivers(result.drivers || []);
      setPagination({
        currentPage: result.pagination?.currentPage || 1,
        totalPages: result.pagination?.totalPages || 1,
        totalDrivers: result.pagination?.totalDrivers || 0,
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, isActive]);

  const fetchStatistics = useCallback(async () => {
    try {
      const response = await api.get("/admin/drivers/statistics");
      setStatistics(response.data.statistics);
    } catch (error) {
      setStatistics(null);
      toast.error(getErrorMessage(error));
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  useEffect(() => {
    fetchStatistics();
  }, [fetchStatistics]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
  };

  const handleFilterChange = (value) => {
    setIsActive(value);
    setPage(1);
  };

  const handleViewDetail = async (driverId) => {
    setSelectedDriver({ loading: true });

    try {
      const response = await api.get(`/admin/drivers/${driverId}`);

      setSelectedDriver({
        ...response.data.driver,
        deliveredOrders: response.data.deliveredOrders,
        activeAssignmentCount: response.data.activeAssignmentCount,
        waitingAssignmentCount: response.data.waitingAssignmentCount,
        deliveringAssignmentCount: response.data.deliveringAssignmentCount,
      });
    } catch (error) {
      setSelectedDriver(null);
      toast.error(getErrorMessage(error));
    }
  };

  const handleToggleStatus = async (driver) => {
    const nextStatus = !driver.isActive;
    const action = nextStatus ? "mở khóa" : "khóa";

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn ${action} tài khoản tài xế "${driver.displayName}" không?`,
    );

    if (!confirmed) return;

    setUpdatingId(driver._id);

    try {
      const response = await api.patch(`/admin/users/${driver._id}/status`, {
        isActive: nextStatus,
      });

      toast.success(
        response.data.message ||
          (nextStatus
            ? "Mở khóa tài khoản thành công."
            : "Khóa tài khoản thành công."),
      );

      await Promise.all([fetchDrivers(), fetchStatistics()]);

      if (selectedDriver?._id === driver._id) {
        setSelectedDriver((current) =>
          current
            ? {
                ...current,
                isActive: nextStatus,
                ...(!nextStatus ? { driverStatus: "OFFLINE" } : {}),
              }
            : current,
        );
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý tài xế</h1>
          <p className="mt-1 text-sm text-gray-500">
            Theo dõi và quản lý tài khoản tài xế của hệ thống.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            fetchDrivers();
            fetchStatistics();
          }}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Làm mới
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Tổng số tài xế"
          value={statistics?.total}
          icon={Bike}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Đang hoạt động"
          value={statistics?.active}
          icon={UserCheck}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          title="Tài khoản đã khóa"
          value={statistics?.inactive}
          icon={UserX}
          color="bg-red-50 text-red-600"
        />
      </div>

      {/* Search and filters */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-3 lg:flex-row"
        >
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm theo tên, email hoặc số điện thoại..."
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <select
            value={isActive}
            onChange={(event) => handleFilterChange(event.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
          >
            <option value="">Tất cả trạng thái tài khoản</option>
            <option value="true">Tài khoản hoạt động</option>
            <option value="false">Tài khoản đã khóa</option>
          </select>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
          >
            <Search size={16} />
            Tìm kiếm
          </button>
        </form>
      </div>

      {/* Driver table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-gray-900">Danh sách tài xế</h2>
            <p className="mt-1 text-xs text-gray-500">
              Tìm thấy {pagination.totalDrivers} tài xế
            </p>
          </div>
          <span className="text-xs text-gray-400">
            Trang {pagination.currentPage} / {pagination.totalPages}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Tài xế</th>
                <th className="px-5 py-4 font-semibold">Số điện thoại</th>
                <th className="px-5 py-4 font-semibold">Ngày tham gia</th>
                <th className="px-5 py-4 font-semibold">Trạng thái tài xế</th>
                <th className="px-5 py-4 text-center font-semibold">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Đang tải danh sách tài xế...
                  </td>
                </tr>
              ) : drivers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <Users className="mx-auto mb-2 text-gray-300" size={32} />
                    <p className="font-medium text-gray-600">
                      Không tìm thấy tài xế
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Thử thay đổi từ khóa hoặc bộ lọc trạng thái.
                    </p>
                  </td>
                </tr>
              ) : (
                drivers.map((driver) => (
                  <tr key={driver._id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {driver.avatarUrl ? (
                          <img
                            src={driver.avatarUrl}
                            alt={driver.displayName}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-50 font-bold text-green-700">
                            {driver.displayName?.charAt(0)?.toUpperCase() ||
                              "T"}
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="max-w-64 truncate font-semibold text-gray-800">
                            {driver.displayName || "Chưa cập nhật"}
                          </p>
                          <p className="max-w-64 truncate text-xs text-gray-500">
                            {driver.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {driver.phone || "—"}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(driver.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <DriverStatusBadge status={driver.driverStatus} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          title="Xem chi tiết"
                          onClick={() => handleViewDetail(driver._id)}
                          className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          title={
                            driver.isActive
                              ? "Khóa tài khoản"
                              : "Mở khóa tài khoản"
                          }
                          disabled={updatingId === driver._id}
                          onClick={() => handleToggleStatus(driver)}
                          className={`rounded-lg border p-2 disabled:opacity-50 ${
                            driver.isActive
                              ? "border-red-100 text-red-600 hover:bg-red-50"
                              : "border-green-100 text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {driver.isActive ? (
                            <Lock size={16} />
                          ) : (
                            <Unlock size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row">
          <p className="text-xs text-gray-500">
            Hiển thị {drivers.length} / {pagination.totalDrivers} tài xế
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="min-w-20 text-center text-sm font-medium text-gray-700">
              {pagination.currentPage} / {pagination.totalPages}
            </span>

            <button
              type="button"
              disabled={page >= pagination.totalPages || loading}
              onClick={() =>
                setPage((current) =>
                  Math.min(pagination.totalPages, current + 1),
                )
              }
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Detail modal */}
      {selectedDriver?.loading ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="rounded-xl bg-white px-8 py-6 text-sm text-gray-600 shadow-xl">
            Đang tải thông tin tài xế...
          </div>
        </div>
      ) : (
        <DriverDetailModal
          driver={selectedDriver}
          onClose={() => setSelectedDriver(null)}
        />
      )}
    </div>
  );
}
