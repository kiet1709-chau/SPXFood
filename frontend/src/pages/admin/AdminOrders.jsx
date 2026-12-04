import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Clock,
  ChefHat,
  Bike,
  CheckCircle2,
  XCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  LoaderCircle,
  MapPin,
  Phone,
  User,
  Store,
  CreditCard,
  CalendarDays,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";

const LIMIT = 10;

const STATUS = {
  PENDING: {
    label: "Chờ xác nhận",
    className: "bg-yellow-100 text-yellow-700",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    className: "bg-blue-100 text-blue-700",
  },
  PREPARING: {
    label: "Đang chuẩn bị",
    className: "bg-orange-100 text-orange-700",
  },
  READY_FOR_PICKUP: {
    label: "Chờ tài xế lấy",
    className: "bg-purple-100 text-purple-700",
  },
  DELIVERING: {
    label: "Đang giao",
    className: "bg-indigo-100 text-indigo-700",
  },
  DELIVERED: {
    label: "Đã giao",
    className: "bg-green-100 text-green-700",
  },
  REJECTED: {
    label: "Nhà hàng từ chối",
    className: "bg-red-100 text-red-700",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-gray-100 text-gray-600",
  },
};

const formatCurrency = (amount) =>
  Number(amount || 0).toLocaleString("vi-VN") + " ₫";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

function StatusBadge({ status }) {
  const config = STATUS[status] || {
    label: status || "Không xác định",
    className: "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function OrderDetailModal({ order, onClose }) {
  if (!order) return null;

  const customer = order.userId || {};
  const restaurant = order.restaurantId || {};
  const driver = order.driverId || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Chi tiết đơn hàng
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Mã đơn: {order.orderCode}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Trạng thái */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                Trạng thái đơn hàng
              </p>
              <StatusBadge status={order.status} />
            </div>

            <div className="text-right">
              <p className="mb-1 text-xs text-gray-400">Ngày đặt hàng</p>
              <p className="text-sm font-medium text-gray-700">
                {formatDate(order.createdAt)}
              </p>
            </div>
          </div>

          {/* Khách hàng và nhà hàng */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-100 p-4">
              <div className="mb-3 flex items-center gap-2">
                <User size={18} className="text-green-600" />
                <h3 className="font-semibold text-gray-800">Khách hàng</h3>
              </div>

              <p className="font-medium text-gray-700">
                {order.customerName || customer.displayName || "—"}
              </p>
              <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                <Phone size={14} />
                {order.phone || customer.phone || "—"}
              </p>
              <p className="mt-2 flex items-start gap-2 text-sm text-gray-500">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                <span>{order.address || "Chưa có địa chỉ"}</span>
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <div className="mb-3 flex items-center gap-2">
                <Store size={18} className="text-green-600" />
                <h3 className="font-semibold text-gray-800">Nhà hàng</h3>
              </div>

              <p className="font-medium text-gray-700">
                {restaurant.name || "Không tìm thấy nhà hàng"}
              </p>
              <p className="mt-2 flex items-start gap-2 text-sm text-gray-500">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                <span>{restaurant.address || "—"}</span>
              </p>
              <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                <Phone size={14} />
                {restaurant.phone || "—"}
              </p>
            </div>
          </div>

          {/* Danh sách món ăn */}
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Package size={18} className="text-green-600" />
              <h3 className="font-semibold text-gray-800">Danh sách món ăn</h3>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-100">
              {(order.items || []).map((item, index) => (
                <div
                  key={`${item.foodId || item.name}-${index}`}
                  className="flex items-center gap-3 border-b border-gray-100 p-4 last:border-0"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                      <ShoppingBag size={22} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                  </div>

                  <p className="shrink-0 text-sm font-semibold text-gray-800">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Ghi chú */}
          {order.note && (
            <div className="rounded-xl bg-yellow-50 p-4">
              <p className="mb-1 text-xs font-semibold uppercase text-yellow-700">
                Ghi chú đơn hàng
              </p>
              <p className="text-sm text-gray-700">{order.note}</p>
            </div>
          )}

          {/* Tài xế */}
          <div className="rounded-xl border border-gray-100 p-4">
            <div className="mb-3 flex items-center gap-2">
              <Bike size={18} className="text-green-600" />
              <h3 className="font-semibold text-gray-800">Tài xế giao hàng</h3>
            </div>

            {order.driverId ? (
              <div>
                <p className="font-medium text-gray-700">
                  {driver.displayName || "Tài xế"}
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                  <Phone size={14} />
                  {driver.phone || "Chưa có số điện thoại"}
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                Đơn hàng chưa được hệ thống phân công tài xế.
              </p>
            )}
          </div>

          {/* Thanh toán */}
          <div className="rounded-xl border border-gray-100 p-4">
            <div className="mb-3 flex items-center gap-2">
              <CreditCard size={18} className="text-green-600" />
              <h3 className="font-semibold text-gray-800">Thanh toán</h3>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Phương thức</span>
              <span className="font-medium text-gray-700">
                {order.paymentMethod === "COD"
                  ? "Tiền mặt khi nhận hàng (COD)"
                  : "Phương thức cũ: " + order.paymentMethod}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-gray-500">Trạng thái thanh toán</span>
              <span className="font-medium text-gray-700">
                {order.paymentStatus === "PAID"
                  ? "Đã thanh toán"
                  : order.paymentStatus === "UNPAID"
                    ? "Chưa thanh toán"
                    : order.paymentStatus || "—"}
              </span>
            </div>
          </div>

          {/* Tổng tiền */}
          <div className="rounded-xl bg-green-50 p-4">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Tiền món ăn</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>

            <div className="mt-2 flex justify-between text-sm text-gray-600">
              <span>Phí giao hàng</span>
              <span>{formatCurrency(order.shippingFee)}</span>
            </div>

            <div className="mt-3 flex justify-between border-t border-green-200 pt-3">
              <span className="font-semibold text-gray-800">
                Tổng thanh toán
              </span>
              <span className="text-xl font-bold text-green-700">
                {formatCurrency(order.total)}
              </span>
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

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [statistics, setStatistics] = useState({});
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);

      const params = {
        page,
        limit: LIMIT,
        search: search.trim(),
      };

      if (statusFilter) {
        params.status = statusFilter;
      }

      const response = await api.get("/admin/orders", { params });
      const data = response.data;

      setOrders(data.orders || []);
      setStatistics(data.statistics || {});
      setTotalOrders(data.pagination?.totalOrders || 0);
      setTotalPages(Math.max(1, data.pagination?.totalPages || 1));
    } catch (error) {
      console.error("Lỗi tải danh sách đơn hàng:", error);
      toast.error(
        error.response?.data?.message || "Không thể tải danh sách đơn hàng.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleReset = () => {
    setSearch("");
    setStatusFilter("");
    setPage(1);
  };

  const handleViewDetail = async (orderId) => {
    try {
      setDetailLoading(true);
      setSelectedOrder(null);

      const response = await api.get(`/admin/orders/${orderId}`);
      setSelectedOrder(response.data.order);
    } catch (error) {
      console.error("Lỗi tải chi tiết đơn hàng:", error);
      toast.error(
        error.response?.data?.message || "Không thể tải chi tiết đơn hàng.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const statCards = [
    {
      label: "Tổng đơn hàng",
      value: statistics.totalOrders || 0,
      icon: ShoppingBag,
      color: "bg-green-50 text-green-600",
    },
    {
      label: "Chờ xác nhận",
      value: statistics.PENDING || 0,
      icon: Clock,
      color: "bg-yellow-50 text-yellow-600",
    },
    {
      label: "Đang chuẩn bị",
      value: statistics.PREPARING || 0,
      icon: ChefHat,
      color: "bg-orange-50 text-orange-600",
    },
    {
      label: "Đang giao",
      value: (statistics.READY_FOR_PICKUP || 0) + (statistics.DELIVERING || 0),
      icon: Bike,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Đã hoàn thành",
      value: statistics.DELIVERED || 0,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Đã hủy / Từ chối",
      value: (statistics.CANCELLED || 0) + (statistics.REJECTED || 0),
      icon: XCircle,
      color: "bg-red-50 text-red-600",
    },
  ];

  const hasActiveFilters = search.trim() !== "" || statusFilter !== "";

  return (
    <div className="space-y-6">
      {/* Tiêu đề */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Quản lý đơn hàng</h1>
          <p className="mt-1 text-sm text-gray-500">
            Theo dõi đơn hàng, thanh toán và quá trình giao hàng.
          </p>
        </div>

        <button
          onClick={fetchOrders}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Làm mới
        </button>
      </div>

      {/* Thống kê */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    {item.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-gray-800">
                    {item.value}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${item.color}`}>
                  <Icon size={23} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bộ lọc */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-gray-800">
          Tìm kiếm và lọc đơn hàng
        </h2>

        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã đơn, khách hàng, số điện thoại, nhà hàng..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100 lg:w-56"
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS).map(([value, config]) => (
              <option key={value} value={value}>
                {config.label}
              </option>
            ))}
          </select>

          <button
            onClick={handleReset}
            disabled={!hasActiveFilters && page === 1}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={16} />
            Đặt lại
          </button>
        </div>
      </div>

      {/* Danh sách */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-gray-800">Danh sách đơn hàng</h2>
            <p className="mt-1 text-xs text-gray-500">
              Tìm thấy {totalOrders} đơn hàng theo điều kiện hiện tại
            </p>
          </div>

          <span className="text-xs text-gray-400">
            Trang {page} / {totalPages}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Mã đơn hàng</th>
                <th className="px-5 py-4 font-semibold">Khách hàng</th>
                <th className="px-5 py-4 font-semibold">Nhà hàng</th>
                <th className="px-5 py-4 font-semibold">Tổng tiền</th>
                <th className="px-5 py-4 font-semibold">Thanh toán</th>
                <th className="px-5 py-4 font-semibold">Trạng thái</th>
                <th className="px-5 py-4 font-semibold">Ngày đặt</th>
                <th className="px-5 py-4 text-center font-semibold">
                  Chi tiết
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <LoaderCircle
                        size={28}
                        className="animate-spin text-green-600"
                      />
                      <span>Đang tải danh sách đơn hàng...</span>
                    </div>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-gray-400">
                      <ShoppingBag size={36} />
                      <p className="font-medium text-gray-600">
                        Không tìm thấy đơn hàng
                      </p>
                      <p className="text-xs">
                        Thử thay đổi từ khóa hoặc bộ lọc.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order._id}
                    className="transition hover:bg-gray-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-green-700">
                        {order.orderCode}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-700">
                        {order.customerName || order.userId?.displayName || "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {order.phone || order.userId?.phone || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-700">
                        {order.restaurantId?.name || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-semibold text-gray-800">
                      {formatCurrency(order.total)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs font-medium text-gray-600">
                        {order.paymentMethod === "COD"
                          ? "COD"
                          : order.paymentMethod || "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={order.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 whitespace-nowrap text-xs text-gray-500">
                        <CalendarDays size={14} />
                        {formatDate(order.createdAt)}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={() => handleViewDetail(order._id)}
                        title="Xem chi tiết"
                        className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-green-200 hover:bg-green-50 hover:text-green-600"
                      >
                        <Eye size={16} />
                      </button>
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
            Đang hiển thị {orders.length} / {totalOrders} đơn hàng
          </p>

          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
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
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Loading chi tiết */}
      {detailLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="flex items-center gap-3 rounded-xl bg-white px-6 py-4 shadow-lg">
            <LoaderCircle size={20} className="animate-spin text-green-600" />
            <span className="text-sm font-medium text-gray-700">
              Đang tải chi tiết đơn hàng...
            </span>
          </div>
        </div>
      )}

      {/* Modal chi tiết */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}
