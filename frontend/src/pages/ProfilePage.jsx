import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/useAuthStore";
import { fetchOrders, cancelOrderApi } from "../services/api";

const STATUS_MAP = {
  PENDING: { label: "Chờ xác nhận", color: "bg-amber-50 text-amber-700" },
  CONFIRMED: { label: "Đã xác nhận", color: "bg-blue-50 text-blue-700" },
  PREPARING: { label: "Đang chuẩn bị", color: "bg-indigo-50 text-indigo-700" },
  READY_FOR_PICKUP: { label: "Đang giao hàng", color: "bg-purple-50 text-purple-700" },
  DELIVERING: { label: "Đang giao hàng", color: "bg-purple-50 text-purple-700" },
  DELIVERED: { label: "Đã giao", color: "bg-emerald-50 text-[#246B4B]" },
  REJECTED: { label: "Nhà hàng đã từ chối", color: "bg-red-50 text-red-600" },
  CANCELLED: { label: "Đã hủy", color: "bg-gray-100 text-gray-600" },
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  // 'overview' (Tổng quan) | 'orders' (Trang phụ xem tất cả lịch sử giao đồ ăn)
  const [activeView, setActiveView] = useState("overview");
  const [isEditing, setIsEditing] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const [form, setForm] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("spxfood_profile") || "{}");
      return {
        displayName: saved.displayName || user?.fullName || user?.displayName || "",
        email: saved.email || user?.email || "",
        phone: saved.phone || user?.phone || "",
        address: user?.address || "",
      };
    } catch {
      return {
        displayName: user?.displayName || "",
        email: user?.email || "",
        phone: user?.phone || "",
        address: user?.address || "",
      };
    }
  });

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    setForm((current) => ({ ...current, address: user?.address || "" }));
  }, [user?.address]);

  // Tải lịch sử đơn hàng của người dùng
  useEffect(() => {
    let active = true;
    setLoadingOrders(true);

    const userId = user?._id || user?.id || "";
    fetchOrders(userId)
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setOrders(res.data);
        }
      })
      .catch((error) => {
        if (active) {
          toast.error(
            error.response?.data?.message || "Không thể tải lịch sử đơn hàng.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingOrders(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSavingAddress(true);

    try {
      const updatedUser = await updateProfile({ address: form.address });
      const updatedForm = { ...form, address: updatedUser.address || "" };

      localStorage.setItem("spxfood_profile", JSON.stringify(updatedForm));
      setForm(updatedForm);
      setIsEditing(false);
      toast.success("Đã lưu địa chỉ mặc định.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể lưu địa chỉ mặc định.",
      );
    } finally {
      setSavingAddress(false);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem("spxfood_profile");
    try {
      if (signOut) await signOut();
    } finally {
      navigate("/signin");
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const response = await cancelOrderApi(cancelTarget._id, cancelReason);
      if (!response.success) {
        throw new Error(response.message || "Không thể hủy đơn hàng.");
      }
      setOrders((current) =>
        current.map((order) =>
          String(order._id) === String(cancelTarget._id)
            ? { ...order, ...response.data }
            : order,
        ),
      );
      toast.success("Đã hủy đơn hàng.");
      setCancelTarget(null);
      setCancelReason("");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Không thể hủy đơn hàng.");
    } finally {
      setCancelling(false);
    }
  };

  const renderOrderCard = (order) => {
    const firstItem = order.items?.[0] || {};
    const totalItems = (order.items || []).reduce((sum, i) => sum + (i.quantity || 1), 0);
    const statusInfo = STATUS_MAP[order.status] || {
      label: order.status || "Đã đặt",
      color: "bg-emerald-50 text-[#246B4B]",
    };
    const dateStr = order.createdAt
      ? new Date(order.createdAt).toLocaleDateString("vi-VN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      : "Hôm nay";

    return (
      <div
        key={order._id || order.orderCode}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-gray-50/60 p-4 transition hover:border-emerald-200 hover:bg-white"
      >
        <div className="flex items-center gap-3.5">
          <img
            src={
              firstItem.image ||
              "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80"
            }
            alt={firstItem.name || "Đơn hàng"}
            className="h-14 w-14 shrink-0 rounded-xl object-cover border border-gray-100 bg-white"
          />
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-gray-900 text-sm">
                {firstItem.name || `Đơn hàng ${order.orderCode || ""}`}
                {order.items?.length > 1 ? ` (+${order.items.length - 1} món khác)` : ""}
              </h4>
              {order.orderCode && (
                <span className="text-[11px] font-semibold text-gray-400">
                  #{order.orderCode}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {dateStr} • {totalItems} món
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.color}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {statusInfo.label}
          </span>

          <span className="text-sm font-extrabold text-gray-900">
            {Number(order.total || 0).toLocaleString("vi-VN")}đ
          </span>

          {order.orderCode && (
            <button
              type="button"
              onClick={() => navigate(`/track-order?orderCode=${encodeURIComponent(order.orderCode)}`)}
              className="rounded-full border border-emerald-200 px-3 py-1.5 text-xs font-bold text-[#246B4B] hover:bg-emerald-50"
            >
              Theo dõi
            </button>
          )}

          {["PENDING", "CONFIRMED"].includes(order.status) && (
            <button
              type="button"
              onClick={() => {
                setCancelTarget(order);
                setCancelReason("");
              }}
              className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
            >
              Hủy đơn hàng
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-transparent py-8 px-4">
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* ==================== CỘT TRÁI: SIDEBAR TÀI KHOẢN ==================== */}
        <aside className="md:col-span-4 space-y-5">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-[#246B4B] text-white flex items-center justify-center text-3xl font-extrabold shadow-md">
              {(form.displayName || "K").charAt(0).toUpperCase()}
            </div>
            <h2 className="text-lg font-bold text-gray-900 mt-3.5">
              {form.displayName || "Khách hàng SPXFood"}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {form.email || form.phone || "Chưa cập nhật email"}
            </p>

            {/* Menu điều hướng nội bộ trong trang cá nhân */}
            <nav className="mt-6 w-full space-y-1.5 text-left">
              <button
                type="button"
                onClick={() => setActiveView("overview")}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  activeView === "overview"
                    ? "bg-[#E6F3EC] text-[#246B4B]"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Tài khoản của tôi</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView("orders")}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  activeView === "orders"
                    ? "bg-[#E6F3EC] text-[#246B4B]"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <span className="flex items-center gap-3">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  <span>Lịch sử giao đồ ăn</span>
                </span>
                {orders.length > 0 && (
                  <span className="rounded-full bg-[#246B4B] px-2 py-0.5 text-[11px] font-bold text-white">
                    {orders.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Đăng xuất</span>
              </button>
            </nav>

            {/* Thẻ banner nhỏ dưới menu giống mẫu */}
            <div className="mt-6 w-full rounded-2xl bg-gradient-to-r from-[#E6F3EC] to-[#D5ECE0] p-4 flex items-center gap-3 text-left">
              <div className="h-10 w-10 shrink-0 rounded-full bg-[#246B4B] text-white flex items-center justify-center font-bold text-lg">
                🍽️
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#246B4B]">Món Ngon Mỗi Ngày!</p>
                <p className="text-[11px] text-gray-600">Giao nhanh tận nơi cùng SPXFood</p>
              </div>
            </div>
          </div>
        </aside>

        {/* ==================== CỘT PHẢI: NỘI DUNG CHÍNH / TRANG PHỤ ==================== */}
        <div className="md:col-span-8 space-y-6">
          {activeView === "overview" ? (
            <>
              {/* 1. Banner Chào mừng */}
              <div className="rounded-3xl bg-gradient-to-r from-[#E6F3EC] to-[#D5ECE0] p-6 sm:p-8 flex items-center justify-between">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-[#246B4B]">
                    Xin chào, {form.displayName || "bạn"}!
                  </h1>
                  <p className="text-sm text-gray-600 mt-1">
                    Chào mừng bạn quay trở lại với SPXFood 🌿
                  </p>
                </div>
              </div>

              {/* 2. Khối Thông tin cá nhân (Có nút Edit để mở form sửa) */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <h2 className="border-l-4 border-[#246B4B] pl-3 text-lg font-bold text-gray-900">
                    Thông tin cá nhân
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsEditing(!isEditing)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-4 py-1.5 text-xs font-semibold text-[#246B4B] hover:bg-emerald-100 transition"
                  >
                    <span>✎</span>
                    <span>{isEditing ? "Hủy" : "Chỉnh sửa"}</span>
                  </button>
                </div>

                {!isEditing ? (
                  <div className="mt-5 space-y-3.5 text-sm">
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-gray-500">Họ và tên</span>
                      <span className="col-span-2 font-semibold text-gray-900">
                        {form.displayName || "Chưa cập nhật"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-gray-500">Địa chỉ Email</span>
                      <span className="col-span-2 font-semibold text-gray-900">
                        {form.email || "Chưa cập nhật"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-gray-500">Số điện thoại</span>
                      <span className="col-span-2 font-semibold text-gray-900">
                        {form.phone || "Chưa cập nhật"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-gray-500">Địa chỉ mặc định</span>
                      <span className="col-span-2 font-semibold text-gray-900">
                        {form.address || "Chưa cập nhật"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSave} className="mt-5 space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Họ và tên
                        </label>
                        <input
                          type="text"
                          required
                          value={form.displayName}
                          onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                          placeholder="Nguyễn Văn A"
                          className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-[#246B4B] outline-none text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Số điện thoại
                        </label>
                        <input
                          type="tel"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="0901 234 567"
                          className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-[#246B4B] outline-none text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="email@example.com"
                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-[#246B4B] outline-none text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Địa chỉ giao hàng mặc định
                      </label>
                      <textarea
                        rows={2}
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:border-[#246B4B] outline-none text-sm"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="px-5 py-2 rounded-xl bg-[#246B4B] hover:bg-[#1d573d] text-white font-semibold text-xs shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingAddress ? "Đang lưu..." : "Lưu địa chỉ"}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* 3. Khối Lịch sử giao đồ ăn (Xem nhanh đơn gần nhất + Nút Xem tất cả) */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="border-l-4 border-[#246B4B] pl-3 text-lg font-bold text-gray-900">
                    Lịch sử giao đồ ăn
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveView("orders")}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 px-4 py-1.5 text-xs font-bold text-[#246B4B] hover:bg-emerald-50 transition"
                  >
                    Xem tất cả →
                  </button>
                </div>

                {loadingOrders ? (
                  <div className="h-20 animate-pulse rounded-2xl bg-gray-100" />
                ) : orders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 py-8 text-center text-sm text-gray-500">
                    Bạn chưa có đơn giao đồ ăn nào.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.slice(0, 2).map(renderOrderCard)}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* ==================== TRANG PHỤ NHỎ: TẤT CẢ LỊCH SỬ GIAO ĐỒ ĂN ==================== */
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 mb-5">
                <div>
                  <h2 className="border-l-4 border-[#246B4B] pl-3 text-lg font-bold text-gray-900">
                    Tất cả giao dịch & lịch sử giao đồ ăn ({orders.length})
                  </h2>
                  <p className="text-xs text-gray-500 mt-1 pl-4">
                    Theo dõi toàn bộ các đơn hàng bạn đã đặt trên SPXFood
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveView("overview")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-1.5 text-xs font-semibold text-gray-700 hover:border-[#246B4B] hover:text-[#246B4B] transition"
                >
                  ← Quay lại trang cá nhân
                </button>
              </div>

              {loadingOrders ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-20 animate-pulse rounded-2xl bg-gray-100" />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">
                  Chưa có giao dịch nào được ghi nhận.
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map(renderOrderCard)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
          >
            <h3 id="cancel-order-title" className="text-lg font-bold text-gray-900">
              Hủy đơn hàng #{cancelTarget.orderCode}
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              Bạn có chắc chắn muốn hủy đơn hàng này không?
            </p>
            <label className="mt-4 block text-xs font-semibold text-gray-700">
              Lý do hủy
              <select
                value={
                  ["Tôi muốn thay đổi địa chỉ giao hàng", "Tôi muốn đổi món", "Tôi đặt nhầm đơn"].includes(cancelReason)
                    ? cancelReason
                    : cancelReason
                      ? "OTHER"
                      : ""
                }
                onChange={(event) => {
                  if (event.target.value === "OTHER") {
                    setCancelReason("");
                  } else {
                    setCancelReason(event.target.value);
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              >
                <option value="">Chọn lý do</option>
                <option value="Tôi muốn thay đổi địa chỉ giao hàng">Tôi muốn thay đổi địa chỉ giao hàng</option>
                <option value="Tôi muốn đổi món">Tôi muốn đổi món</option>
                <option value="Tôi đặt nhầm đơn">Tôi đặt nhầm đơn</option>
                <option value="OTHER">Lý do khác</option>
              </select>
            </label>
            {(!["", "Tôi muốn thay đổi địa chỉ giao hàng", "Tôi muốn đổi món", "Tôi đặt nhầm đơn"].includes(cancelReason) ||
              cancelReason === "") && (
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
                placeholder="Nhập lý do hủy..."
                className="mt-3 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => {
                  setCancelTarget(null);
                  setCancelReason("");
                }}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700"
              >
                Quay lại
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelOrder}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {cancelling ? "Đang hủy..." : "Xác nhận hủy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}