import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ClipboardList,
  Phone,
  MapPin,
  Check,
  X,
  ChefHat,
  PackageCheck,
  RefreshCw,
} from "lucide-react";
import api from "@/lib/axios";

const statusTabs = [
  { key: "ALL", label: "Tất cả đơn" },
  { key: "PENDING", label: "Đơn mới chờ nhận" },
  { key: "PREPARING", label: "Đang chuẩn bị" },
  { key: "READY_FOR_PICKUP", label: "Sẵn sàng giao" },
  { key: "DELIVERED", label: "Đã hoàn thành" },
  { key: "REJECTED", label: "Đã từ chối" },
];

const statusBadges = {
  PENDING: { label: "Chờ quán xác nhận", className: "bg-amber-100 text-amber-800" },
  CONFIRMED: { label: "Đã xác nhận", className: "bg-blue-100 text-blue-800" },
  PREPARING: { label: "Bếp đang chuẩn bị", className: "bg-indigo-100 text-indigo-800" },
  READY_FOR_PICKUP: { label: "Sẵn sàng giao tài xế", className: "bg-green-100 text-green-800" },
  DELIVERING: { label: "Tài xế đang giao", className: "bg-cyan-100 text-cyan-800" },
  DELIVERED: { label: "Giao thành công", className: "bg-emerald-100 text-emerald-800" },
  REJECTED: { label: "Quán đã từ chối", className: "bg-red-100 text-red-800" },
  CANCELLED: { label: "Khách đã hủy", className: "bg-gray-200 text-gray-700" },
};

const RestaurantOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await api.get("/orders/restaurant");
      setOrders(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Lỗi tải danh sách đơn hàng.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleUpdateStatus = async (orderId, nextStatus, successMsg) => {
    try {
      setUpdatingId(orderId);
      const res = await api.patch(`/orders/${orderId}/restaurant-status`, {
        status: nextStatus,
      });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? res.data.data : o))
      );
      toast.success(successMsg);
    } catch (err) {
      toast.error(err.response?.data?.message || "Cập nhật trạng thái thất bại.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders =
    activeTab === "ALL"
      ? orders
      : orders.filter((o) => o.status === activeTab);

  return (
    <div className="space-y-6">
      {/* Thanh tab lọc trạng thái + nút làm mới */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {statusTabs.map((tab) => {
            const count =
              tab.key === "ALL"
                ? orders.length
                : orders.filter((o) => o.status === tab.key).length;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.key
                    ? "bg-green-600 text-white shadow-sm"
                    : "border bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <button
          onClick={fetchOrders}
          className="inline-flex items-center gap-1.5 rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={14} /> Làm mới đơn
        </button>
      </div>

      {/* Danh sách đơn hàng */}
      {loading ? (
        <div className="rounded-2xl border bg-white p-8 text-center text-sm text-gray-500">
          Đang tải danh sách đơn hàng...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border bg-white p-12 text-center text-gray-500">
          <ClipboardList className="mx-auto mb-2 text-gray-300" size={40} />
          <p className="text-sm font-medium">Không có đơn hàng nào ở trạng thái này.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredOrders.map((order) => {
            const badge = statusBadges[order.status] || {
              label: order.status,
              className: "bg-gray-100 text-gray-700",
            };
            const isBusy = updatingId === order._id;

            return (
              <div
                key={order._id}
                className="flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm"
              >
                <div>
                  {/* Header đơn hàng */}
                  <div className="flex items-start justify-between border-b pb-3">
                    <div>
                      <span className="text-base font-bold text-gray-900">
                        #{order.orderCode}
                      </span>
                      <p className="text-xs text-gray-400">
                        {new Date(order.createdAt).toLocaleString("vi-VN")}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {/* Thông tin khách hàng */}
                  <div className="mt-3 space-y-1 text-xs text-gray-600">
                    <p className="font-semibold text-gray-800">
                      Khách hàng: {order.customerName}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone size={13} className="text-gray-400" /> {order.phone}
                    </p>
                    <p className="flex items-start gap-1.5">
                      <MapPin size={13} className="mt-0.5 shrink-0 text-gray-400" />
                      <span>{order.address}</span>
                    </p>
                    {order.note && (
                      <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-800">
                        Ghi chú: {order.note}
                      </p>
                    )}
                  </div>

                  {/* Danh sách món đặt */}
                  <div className="mt-3 space-y-1.5 border-t border-dashed pt-3">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-gray-700">
                          <strong className="text-green-700">{item.quantity}x</strong>{" "}
                          {item.name}
                        </span>
                        <span className="font-medium text-gray-800">
                          {(item.price * item.quantity).toLocaleString("vi-VN")} đ
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tổng tiền & Nút hành động */}
                <div className="mt-4 border-t pt-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                      Thanh toán: <strong>{order.paymentMethod}</strong>
                    </span>
                    <span className="text-base font-bold text-green-700">
                      Tổng: {Number(order.total).toLocaleString("vi-VN")} đ
                    </span>
                  </div>

                  {/* Nút thao tác theo trạng thái */}
                  {order.status === "PENDING" && (
                    <div className="mt-3 flex gap-2">
                      <button
                        disabled={isBusy}
                        onClick={() =>
                          handleUpdateStatus(
                            order._id,
                            "PREPARING",
                            `Đã nhận đơn #${order.orderCode} và chuyển sang bếp chuẩn bị!`
                          )
                        }
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        <Check size={15} /> Nhận đơn & Chế biến
                      </button>
                      <button
                        disabled={isBusy}
                        onClick={() => {
                          if (window.confirm("Bạn chắc chắn muốn từ chối đơn hàng này?")) {
                            handleUpdateStatus(
                              order._id,
                              "REJECTED",
                              `Đã từ chối đơn #${order.orderCode}.`
                            );
                          }
                        }}
                        className="flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                      >
                        <X size={15} /> Từ chối
                      </button>
                    </div>
                  )}

                  {(order.status === "CONFIRMED" || order.status === "PREPARING") && (
                    <div className="mt-3">
                      <button
                        disabled={isBusy}
                        onClick={() =>
                          handleUpdateStatus(
                            order._id,
                            "READY_FOR_PICKUP",
                            `Đơn #${order.orderCode} đã sẵn sàng giao cho tài xế!`
                          )
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <PackageCheck size={16} /> Báo món đã xong — Sẵn sàng giao
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RestaurantOrdersPage;