import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  RotateCcw,
  Store,
  MapPin,
  Phone,
  Mail,
  Star,
  Eye,
  Power,
  ChevronLeft,
  ChevronRight,
  X,
  LoaderCircle,
  ImageOff,
  Utensils,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";

const LIMIT = 10;

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const getOwnerName = (restaurant) => {
  return restaurant?.ownerId?.displayName || "Chưa có thông tin";
};

const getOwnerEmail = (restaurant) => {
  return restaurant?.ownerId?.email || "—";
};

const getOwnerPhone = (restaurant) => {
  return restaurant?.ownerId?.phone || "—";
};

function StatusBadge({ isActive }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive ? "bg-green-500" : "bg-gray-400"
        }`}
      />
      {isActive ? "Đang hoạt động" : "Tạm ngừng"}
    </span>
  );
}

function RestaurantDetailModal({ restaurant, onClose }) {
  if (!restaurant) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Chi tiết nhà hàng
            </h2>
            <p className="text-sm text-gray-500">
              Thông tin chi tiết nhà hàng trong hệ thống
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            {restaurant.logo ? (
              <img
                src={restaurant.logo}
                alt={restaurant.name}
                className="h-20 w-20 rounded-2xl border border-gray-100 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-green-50 text-green-600">
                <Store size={32} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <h3 className="text-xl font-bold text-gray-800">
                {restaurant.name}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {restaurant.category || "Chưa phân loại"}
              </p>
              <div className="mt-2">
                <StatusBadge isActive={restaurant.isActive} />
              </div>
            </div>
          </div>

          {restaurant.coverImage && (
            <img
              src={restaurant.coverImage}
              alt="Ảnh bìa nhà hàng"
              className="mb-6 h-40 w-full rounded-xl object-cover"
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-gray-50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                Chủ nhà hàng
              </p>
              <p className="font-semibold text-gray-800">
                {getOwnerName(restaurant)}
              </p>
              <p className="mt-1 break-all text-sm text-gray-500">
                {getOwnerEmail(restaurant)}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {getOwnerPhone(restaurant)}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                Thông tin liên hệ
              </p>
              <p className="flex items-center gap-2 text-sm text-gray-700">
                <Phone size={15} className="shrink-0 text-gray-400" />
                {restaurant.phone || "Chưa cập nhật"}
              </p>
              <p className="mt-2 flex items-center gap-2 break-all text-sm text-gray-700">
                <Mail size={15} className="shrink-0 text-gray-400" />
                {restaurant.email || "Chưa cập nhật"}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4 sm:col-span-2">
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                Địa chỉ
              </p>
              <p className="flex items-start gap-2 text-sm text-gray-700">
                <MapPin size={16} className="mt-0.5 shrink-0 text-gray-400" />
                {restaurant.address || "Chưa cập nhật"}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4 sm:col-span-2">
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                Mô tả
              </p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
                {restaurant.description || "Chưa có mô tả."}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                Đánh giá
              </p>
              <p className="flex items-center gap-2 font-semibold text-gray-800">
                <Star size={17} className="fill-yellow-400 text-yellow-400" />
                {Number(restaurant.rating || 0).toFixed(1)} / 5
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                Thời gian giao hàng
              </p>
              <p className="font-semibold text-gray-800">
                {restaurant.deliveryTime || "Chưa cập nhật"}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4 sm:col-span-2">
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                Ngày tạo
              </p>
              <p className="text-sm text-gray-700">
                {formatDate(restaurant.createdAt)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-gray-100 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-lg bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminRestaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [page, setPage] = useState(1);
  const [totalRestaurants, setTotalRestaurants] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchRestaurants = useCallback(async () => {
    try {
      setLoading(true);

      const params = {
        page,
        limit: LIMIT,
        search: search.trim(),
      };

      if (statusFilter !== "all") {
        params.isActive = statusFilter;
      }

      const response = await api.get("/admin/restaurants", { params });
      const data = response.data;

      setRestaurants(data.restaurants || []);
      setTotalRestaurants(
        data.pagination?.totalRestaurants ?? data.totalRestaurants ?? 0,
      );
      setTotalPages(
        Math.max(1, data.pagination?.totalPages ?? data.totalPages ?? 1),
      );
    } catch (error) {
      console.error("Lỗi tải danh sách nhà hàng:", error);
      toast.error(
        error.response?.data?.message || "Không thể tải danh sách nhà hàng.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  const currentPageStats = useMemo(() => {
    return {
      active: restaurants.filter((item) => item.isActive).length,
      inactive: restaurants.filter((item) => !item.isActive).length,
    };
  }, [restaurants]);

  const hasActiveFilters = search.trim() !== "" || statusFilter !== "all";

  const handleRefresh = () => {
    fetchRestaurants();
  };

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleViewDetail = async (restaurantId) => {
    try {
      setDetailLoading(true);
      setSelectedRestaurant(null);

      const response = await api.get(`/admin/restaurants/${restaurantId}`);

      setSelectedRestaurant(response.data.restaurant);
    } catch (error) {
      console.error("Lỗi tải chi tiết nhà hàng:", error);
      toast.error(
        error.response?.data?.message || "Không thể tải thông tin nhà hàng.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async (restaurant) => {
    const nextStatus = !restaurant.isActive;

    const confirmed = window.confirm(
      nextStatus
        ? `Bạn có chắc muốn mở hoạt động cho nhà hàng "${restaurant.name}"?`
        : `Bạn có chắc muốn tạm ngừng nhà hàng "${restaurant.name}"?`,
    );

    if (!confirmed) return;

    try {
      setUpdatingId(restaurant._id);

      await api.patch(`/admin/restaurants/${restaurant._id}/status`, {
        isActive: nextStatus,
      });

      toast.success(
        nextStatus ? "Đã mở hoạt động nhà hàng." : "Đã tạm ngừng nhà hàng.",
      );

      await fetchRestaurants();
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái nhà hàng:", error);
      toast.error(
        error.response?.data?.message ||
          "Không thể cập nhật trạng thái nhà hàng.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tiêu đề trang */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Quản lý nhà hàng</h1>
          <p className="mt-1 text-sm text-gray-500">
            Theo dõi thông tin và trạng thái hoạt động của các nhà hàng.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Làm mới
        </button>
      </div>

      {/* Thống kê */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Tổng số nhà hàng
              </p>
              <p className="mt-2 text-3xl font-bold text-gray-800">
                {totalRestaurants}
              </p>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <Store size={24} />
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400">
            Tổng số nhà hàng trong hệ thống
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Đang hoạt động
              </p>
              <p className="mt-2 text-3xl font-bold text-green-600">
                {currentPageStats.active}
              </p>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <Power size={24} />
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400">
            Số nhà hàng đang hoạt động ở trang hiện tại
          </p>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Tạm ngừng</p>
              <p className="mt-2 text-3xl font-bold text-gray-600">
                {currentPageStats.inactive}
              </p>
            </div>
            <div className="rounded-xl bg-gray-100 p-3 text-gray-500">
              <Store size={24} />
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400">
            Số nhà hàng tạm ngừng ở trang hiện tại
          </p>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-green-600" />
          <h2 className="font-semibold text-gray-800">Bộ lọc nhà hàng</h2>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Tìm theo tên, địa chỉ, danh mục, email..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => handleStatusFilterChange(event.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100 lg:w-52"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Tạm ngừng</option>
          </select>

          <button
            onClick={handleResetFilters}
            disabled={!hasActiveFilters && page === 1}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={16} />
            Đặt lại
          </button>
        </div>
      </div>

      {/* Bảng nhà hàng */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-gray-800">Danh sách nhà hàng</h2>
            <p className="mt-1 text-xs text-gray-500">
              Tìm thấy {totalRestaurants} nhà hàng
            </p>
          </div>
          <span className="text-xs text-gray-400">
            Trang {page} / {totalPages}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Nhà hàng</th>
                <th className="px-5 py-4 font-semibold">Chủ nhà hàng</th>
                <th className="px-5 py-4 font-semibold">Liên hệ</th>
                <th className="px-5 py-4 font-semibold">Đánh giá</th>
                <th className="px-5 py-4 font-semibold">Trạng thái</th>
                <th className="px-5 py-4 text-center font-semibold">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <LoaderCircle
                        size={28}
                        className="animate-spin text-green-600"
                      />
                      <span>Đang tải danh sách nhà hàng...</span>
                    </div>
                  </td>
                </tr>
              ) : restaurants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <Store size={36} />
                      <p className="font-medium text-gray-600">
                        Không tìm thấy nhà hàng
                      </p>
                      <p className="text-xs">
                        Thử thay đổi từ khóa hoặc bộ lọc.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                restaurants.map((restaurant) => (
                  <tr
                    key={restaurant._id}
                    className="transition hover:bg-gray-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {restaurant.logo ? (
                          <img
                            src={restaurant.logo}
                            alt={restaurant.name}
                            className="h-12 w-12 shrink-0 rounded-xl border border-gray-100 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600">
                            <Utensils size={20} />
                          </div>
                        )}

                        <div className="max-w-[220px]">
                          <p className="truncate font-semibold text-gray-800">
                            {restaurant.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {restaurant.category || "Chưa phân loại"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-700">
                        {getOwnerName(restaurant)}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {getOwnerEmail(restaurant)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-gray-700">
                        {restaurant.phone || getOwnerPhone(restaurant)}
                      </p>
                      <p className="mt-1 max-w-[180px] truncate text-xs text-gray-400">
                        {restaurant.address || "Chưa có địa chỉ"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                        <Star
                          size={15}
                          className="fill-yellow-400 text-yellow-400"
                        />
                        {Number(restaurant.rating || 0).toFixed(1)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge isActive={restaurant.isActive} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleViewDetail(restaurant._id)}
                          title="Xem chi tiết"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-green-200 hover:bg-green-50 hover:text-green-600"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          onClick={() => handleToggleStatus(restaurant)}
                          disabled={updatingId === restaurant._id}
                          title={
                            restaurant.isActive
                              ? "Tạm ngừng nhà hàng"
                              : "Mở hoạt động nhà hàng"
                          }
                          className={`rounded-lg border p-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            restaurant.isActive
                              ? "border-red-100 text-red-500 hover:bg-red-50"
                              : "border-green-100 text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {updatingId === restaurant._id ? (
                            <LoaderCircle size={16} className="animate-spin" />
                          ) : (
                            <Power size={16} />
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

        {/* Phân trang */}
        <div className="flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-gray-500">
            Đang hiển thị {restaurants.length} / {totalRestaurants} nhà hàng
          </p>

          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Trang trước"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="min-w-24 text-center text-sm font-medium text-gray-700">
              Trang {page} / {totalPages}
            </span>

            <button
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages || loading}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Trang tiếp"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Modal chi tiết */}
      {detailLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="flex items-center gap-3 rounded-xl bg-white px-6 py-4 shadow-lg">
            <LoaderCircle size={20} className="animate-spin text-green-600" />
            <span className="text-sm font-medium text-gray-700">
              Đang tải thông tin nhà hàng...
            </span>
          </div>
        </div>
      )}

      {selectedRestaurant && (
        <RestaurantDetailModal
          restaurant={selectedRestaurant}
          onClose={() => setSelectedRestaurant(null)}
        />
      )}
    </div>
  );
}
