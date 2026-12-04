import { useEffect, useState } from "react";
import {
  ShoppingCart,
  Wallet,
  Users,
  Star,
  ArrowUpRight,
  CalendarDays,
  Store,
  Bike,
  TrendingUp,
} from "lucide-react";

import api from "@/lib/axios";

// Trạng thái đơn hàng
const orderStatuses = {
  PENDING: {
    label: "Chờ xác nhận",
    style: "bg-amber-50 text-amber-700",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    style: "bg-blue-50 text-blue-700",
  },
  PREPARING: {
    label: "Đang chuẩn bị",
    style: "bg-orange-50 text-orange-700",
  },
  READY_FOR_PICKUP: {
    label: "Chờ giao",
    style: "bg-indigo-50 text-indigo-700",
  },
  DELIVERING: {
    label: "Đang giao",
    style: "bg-sky-50 text-sky-700",
  },
  DELIVERED: {
    label: "Đã giao",
    style: "bg-green-50 text-green-700",
  },
  CANCELLED: {
    label: "Đã hủy",
    style: "bg-red-50 text-red-700",
  },
  REJECTED: {
    label: "Bị từ chối",
    style: "bg-red-50 text-red-700",
  },
};

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Lấy dữ liệu Dashboard từ backend
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/admin/dashboard");

        setDashboard(response.data);
      } catch (err) {
        console.error("Lỗi lấy dữ liệu Dashboard:", err);

        setError(
          err.response?.data?.message || "Không thể tải dữ liệu Dashboard.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  // Dữ liệu thống kê
  const stats = dashboard?.statistics;

  const statistics = [
    {
      title: "Tổng đơn hàng",
      value: stats?.totalOrders ?? "—",
      description: "Tổng đơn hàng toàn hệ thống",
      icon: ShoppingCart,
      iconStyle: "bg-green-50 text-green-600",
    },
    {
      title: "Tổng doanh thu",
      value:
        stats?.totalRevenue != null
          ? `${Number(stats.totalRevenue).toLocaleString("vi-VN")}đ`
          : "—",
      description: "Doanh thu từ đơn đã giao",
      icon: Wallet,
      iconStyle: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Tổng tài khoản",
      value: stats?.totalUsers ?? "—",
      description: "Tất cả người dùng",
      icon: Users,
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      title: "Đánh giá trung bình",
      value: stats?.averageRating != null ? `${stats.averageRating}/5` : "—",
      description: "Đánh giá các nhà hàng",
      icon: Star,
      iconStyle: "bg-amber-50 text-amber-500",
    },
  ];

  // Đơn hàng gần đây và dữ liệu biểu đồ
  const recentOrders = dashboard?.recentOrders || [];
  const orderOverview = dashboard?.orderOverview || [];

  const maxOrderCount = Math.max(...orderOverview.map((item) => item.count), 1);

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-800">
          Admin Dashboard
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Tổng quan hoạt động của nền tảng SPXFood
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-600">
          Đang tải dữ liệu Dashboard...
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-gray-500">{item.title}</p>

                  <p className="mt-2 text-2xl font-bold text-gray-800">
                    {item.value}
                  </p>

                  <p className="mt-1 truncate text-xs text-gray-400">
                    {item.description}
                  </p>
                </div>

                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${item.iconStyle}`}
                >
                  <Icon size={23} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart and recent orders */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Order overview */}
        <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm xl:col-span-5">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-gray-800">Order Overview</h2>

              <p className="mt-1 text-xs text-gray-400">
                Tổng quan đơn hàng theo thời gian
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-600">
              <CalendarDays size={14} />
              <span>7 ngày gần đây</span>
            </div>
          </div>

          {/* Chart */}
          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-gray-400">
              Đang tải biểu đồ...
            </div>
          ) : orderOverview.length > 0 ? (
            <div>
              <div className="flex h-64 items-end justify-between gap-3 border-b border-l border-gray-200 px-3 pb-2">
                {orderOverview.map((item) => {
                  const height =
                    item.count === 0 ? 0 : (item.count / maxOrderCount) * 100;

                  const date = new Date(`${item.date}T00:00:00+07:00`);

                  const label = date.toLocaleDateString("vi-VN", {
                    weekday: "short",
                    timeZone: "Asia/Ho_Chi_Minh",
                  });

                  return (
                    <div
                      key={item.date}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <span className="text-xs text-gray-500">
                        {item.count}
                      </span>

                      <div className="flex h-full w-full items-end justify-center">
                        <div
                          className="w-full max-w-10 rounded-t-md bg-green-500 transition-all"
                          style={{
                            height: `${height}%`,
                            minHeight: item.count > 0 ? "4px" : "0",
                          }}
                        />
                      </div>

                      <span className="text-xs text-gray-400">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-green-50">
                <TrendingUp size={22} className="text-green-600" />
              </div>

              <p className="text-sm font-medium text-gray-600">
                Chưa có dữ liệu thống kê
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Chưa có đơn hàng trong 7 ngày gần đây
              </p>
            </div>
          )}
        </section>

        {/* Recent orders */}
        <section className="min-w-0 rounded-xl border border-gray-100 bg-white p-5 shadow-sm xl:col-span-7">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-gray-800">Recent Orders</h2>

              <p className="mt-1 text-xs text-gray-400">
                Các đơn hàng mới nhất
              </p>
            </div>

            <a
              href="/admin/orders"
              className="flex shrink-0 items-center gap-1 text-xs font-semibold text-green-600 transition-colors hover:text-green-700"
            >
              Xem tất cả
              <ArrowUpRight size={15} />
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-400">
                  <th className="px-2 py-3 font-medium">Mã đơn</th>

                  <th className="px-2 py-3 font-medium">Khách hàng</th>

                  <th className="px-2 py-3 font-medium">Tổng tiền</th>

                  <th className="px-2 py-3 font-medium">Trạng thái</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-12 text-center text-sm text-gray-400"
                    >
                      Đang tải đơn hàng...
                    </td>
                  </tr>
                ) : recentOrders.length > 0 ? (
                  recentOrders.map((order) => {
                    const status = orderStatuses[order.status] || {
                      label: order.status,
                      style: "bg-gray-100 text-gray-600",
                    };

                    return (
                      <tr
                        key={order._id}
                        className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                      >
                        <td className="px-2 py-4 font-medium text-gray-700">
                          #{order.orderCode}
                        </td>

                        <td className="px-2 py-4 text-gray-600">
                          {order.customerName ||
                            order.userId?.displayName ||
                            "Khách hàng"}
                        </td>

                        <td className="px-2 py-4 font-medium text-gray-700">
                          {Number(order.total || 0).toLocaleString("vi-VN")}đ
                        </td>

                        <td className="px-2 py-4">
                          <span
                            className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${status.style}`}
                          >
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center">
                      <div className="flex flex-col items-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-50">
                          <ShoppingCart size={23} className="text-gray-400" />
                        </div>

                        <p className="text-sm font-medium text-gray-600">
                          Chưa có đơn hàng
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          Đơn hàng mới sẽ xuất hiện tại đây
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Quick management links */}
      <section>
        <h2 className="mb-3 text-base font-semibold text-gray-800">
          Quản lý nhanh
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <a
            href="/admin/restaurants"
            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition hover:border-green-200 hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
              <Store size={20} />
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-800">Nhà hàng</p>

              <p className="text-xs text-gray-400">Quản lý nhà hàng</p>
            </div>
          </a>

          <a
            href="/admin/drivers"
            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition hover:border-green-200 hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <Bike size={20} />
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-800">Tài xế</p>

              <p className="text-xs text-gray-400">Quản lý tài xế</p>
            </div>
          </a>

          <a
            href="/admin/users"
            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition hover:border-green-200 hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Users size={20} />
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-800">Tài khoản</p>

              <p className="text-xs text-gray-400">Quản lý người dùng</p>
            </div>
          </a>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
