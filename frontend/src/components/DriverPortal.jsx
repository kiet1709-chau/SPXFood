import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  CircleUserRound,
  ClipboardList,
  Clock3,
  Home,
  MapPin,
  Phone,
  RefreshCw,
  Truck,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/useAuthStore";
import Brand from "./Brand";
import {
  fetchDriverAssignments,
  fetchAvailableOrders,
  fetchDriverQueue,
  fetchDriverNotifications,
  fetchDriverProfile,
  fetchDriverSettings,
  markAllDriverNotificationsRead,
  markDriverNotificationRead,
  saveDriverProfile,
  acceptAvailableOrder,
  updateAutoAccept,
  updateAssignmentStatus,
  updateDriverStatus,
} from "../services/deliveryApi";
import DeliveryMap from "./DeliveryMap";
import DeliveryProgress from "./DeliveryProgress";

const STATUS_LABELS = {
  PENDING: "Chờ nhận đơn",
  ASSIGNED: "Đang tới quán",
  READY_FOR_PICKUP: "Quán đã chuẩn bị xong",
  PICKED_UP: "Đã lấy hàng",
  DELIVERING: "Đang giao",
  DELIVERED: "Đã giao",
  FAILED: "Giao không thành công",
  RETURNING: "Đang hoàn trả",
  RETURNED: "Đã hoàn trả",
  CANCELLED: "Đã hủy",
};

const ACTIVE_STATUSES = [
  "ASSIGNED",
  "READY_FOR_PICKUP",
  "PICKED_UP",
  "DELIVERING",
  "FAILED",
  "RETURNING",
];
const FAILURE_REASONS = [
  "Khách không nghe máy / không liên lạc được",
  "Khách báo hủy / không nhận hàng",
  "Sai địa chỉ giao hàng",
  "Khách hẹn giao lại thời điểm khác",
];

const formatMoney = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;

function Avatar({ src, name, size = "h-12 w-12" }) {
  const [failedSrc, setFailedSrc] = useState("");
  const initials = (name || "Tài xế")
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={name || "Tài xế"}
        onError={() => setFailedSrc(src)}
        className={`${size} shrink-0 rounded-full border border-border object-cover`}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name || "Tài xế"}
      className={`${size} inline-flex shrink-0 items-center justify-center rounded-full border border-primary/15 bg-secondary font-bold text-primary`}
    >
      {initials}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, tone = "primary" }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${
          tone === "blue"
            ? "bg-blue-50 text-blue-600"
            : "bg-secondary text-primary"
        }`}
      >
        <Icon size={21} />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold leading-tight text-foreground">
          {value}
        </p>
      </div>
    </div>
  );
}

function DriverProfileForm({
  profile,
  setProfile,
  onSave,
  onCancel,
  onLogout,
  saving,
}) {
  return (
    <form
      onSubmit={onSave}
      className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7"
    >
      <div>
        <h2 className="text-lg font-bold text-foreground">Thông tin cá nhân</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cập nhật thông tin liên hệ và phương tiện giao hàng.
        </p>
      </div>
      <div className="flex flex-col items-center gap-4 rounded-xl bg-secondary/40 p-5 sm:flex-row">
        <Avatar
          src={profile.avatarUrl}
          name={profile.displayName}
          size="h-24 w-24"
        />

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <h3 className="text-lg font-semibold text-foreground">
            {profile.displayName || "Chưa cập nhật họ tên"}
          </h3>

          <span className="mt-2 inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700">
            <span className="mr-2 h-2 w-2 rounded-full bg-green-600" />
            Tài xế
          </span>

          <p className="mt-2 text-sm text-muted-foreground">
            Thông tin tài khoản tài xế SPXFood
          </p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-foreground">
          Họ và tên
          <input
            type="text"
            required
            value={profile.displayName || ""}
            onChange={(event) =>
              setProfile((current) => ({
                ...current,
                displayName: event.target.value,
              }))
            }
            className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          Số điện thoại
          <input
            type="tel"
            required
            value={profile.phone || ""}
            onChange={(event) =>
              setProfile((current) => ({
                ...current,
                phone: event.target.value,
              }))
            }
            className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <label className="text-sm font-medium text-foreground sm:col-span-2">
          Email
          <input
            type="email"
            readOnly
            value={profile.email || ""}
            className="mt-1.5 w-full rounded-lg border border-input bg-muted px-3 py-2 text-sm text-muted-foreground outline-none"
          />
        </label>
      </div>
      <div className="border-t border-border pt-5">
        <h3 className="text-sm font-bold text-foreground">
          Phương tiện giao hàng
        </h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-foreground">
            Loại phương tiện
            <input
              type="text"
              value={profile.vehicleType || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  vehicleType: event.target.value,
                }))
              }
              placeholder="Ví dụ: Xe máy"
              className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Biển số xe
            <input
              type="text"
              value={profile.vehiclePlate || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  vehiclePlate: event.target.value,
                }))
              }
              placeholder="Nhập biển số xe"
              className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-3">
        <button
          type="button"
          onClick={onLogout}
          className="rounded-xl border border-destructive/30 px-4 py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/5"
        >
          Đăng xuất
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50"
          >
            Hủy thay đổi
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            <Check size={17} />
            {saving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </form>
  );
}

export default function DriverPortal() {
  const navigate = useNavigate();
  const setAuthUser = useAuthStore((state) => state.setUser);
  const signOut = useAuthStore((state) => state.signOut);
  const [activeTab, setActiveTab] = useState("ACTIVE");
  const [profile, setProfile] = useState({
    displayName: "",
    email: "",
    avatarUrl: "",
    phone: "",
    vehicleType: "",
    vehiclePlate: "",
    driverStatus: null,
    autoAcceptOrders: null,
  });
  const [savedProfile, setSavedProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [availableOrders, setAvailableOrders] = useState([]);
  const [driverQueue, setDriverQueue] = useState({ current: null, waiting: [], activeCount: 0 });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [selectedOrderCode, setSelectedOrderCode] = useState("");
  const [historyFilter, setHistoryFilter] = useState("ALL");
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [note, setNote] = useState("");
  const [selectedReason, setSelectedReason] = useState(FAILURE_REASONS[0]);
  const [customReason, setCustomReason] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [isPaidConfirm, setIsPaidConfirm] = useState(true);
  const [loading, setLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState("");
  const isDriverActive = ["ONLINE", "BUSY"].includes(profile.driverStatus);
  const driverStatusLabel =
    profile.driverStatus === "BUSY"
      ? "Đang giao hàng"
      : profile.driverStatus === "ONLINE"
        ? "Đang hoạt động"
        : profile.driverStatus === "OFFLINE"
          ? "Đang ngoại tuyến"
          : "Đang tải trạng thái...";

  async function loadAll(preferredCode = "") {
    setLoading(true);
    setError("");
    try {
      const [nextProfile, nextSettings, nextAssignments, nextQueue, nextAvailable] = await Promise.all([
        fetchDriverProfile(),
        fetchDriverSettings(),
        fetchDriverAssignments({ status: "ALL" }),
        fetchDriverQueue(),
        fetchAvailableOrders(),
      ]);
      const mergedProfile = { ...nextProfile, ...nextSettings };
      setProfile(mergedProfile);
      setSavedProfile(mergedProfile);
      setAuthUser(mergedProfile);
      setAssignments(nextAssignments);
      setDriverQueue(nextQueue);
      setAvailableOrders(nextAvailable);

      const active = nextAssignments.filter((order) =>
        ACTIVE_STATUSES.includes(order.status),
      );
      const pending = nextAssignments.filter(
        (order) => order.status === "PENDING",
      );
      const candidate =
        preferredCode ||
        selectedOrderCode ||
        active[0]?.orderCode ||
        pending[0]?.orderCode ||
        nextAssignments[0]?.orderCode ||
        "";
      setSelectedOrderCode(candidate);
      return true;
    } catch (loadError) {
      setError(loadError.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // Load once when the driver workspace opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadNotifications = useCallback(async (showError = false) => {
    try {
      const result = await fetchDriverNotifications();
      setNotifications(result.data || []);
      setUnreadCount(result.unreadCount || 0);
      setNotificationError("");
    } catch (loadError) {
      setNotificationError(loadError.message || "Không thể tải thông báo.");
      if (showError)
        toast.error(loadError.message || "Không thể tải thông báo.");
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(() => loadNotifications(), 30000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadAll(selectedOrderCode);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [selectedOrderCode]);

  const pendingOrders = useMemo(
    () => assignments.filter((order) => order.status === "PENDING"),
    [assignments],
  );
  const activeOrders = useMemo(
    () => assignments.filter((order) => ACTIVE_STATUSES.includes(order.status)),
    [assignments],
  );
  const completedOrders = useMemo(
    () =>
      assignments.filter((order) =>
        ["DELIVERED", "RETURNED", "CANCELLED"].includes(order.status),
      ),
    [assignments],
  );
  const historyOrders = useMemo(() => {
    if (historyFilter === "DELIVERED") {
      return completedOrders.filter((order) => order.status === "DELIVERED");
    }
    if (historyFilter === "FAILED_RETURN") {
      return completedOrders.filter((order) =>
        ["RETURNED", "CANCELLED"].includes(order.status),
      );
    }
    return completedOrders;
  }, [completedOrders, historyFilter]);
  const visibleOrders = useMemo(() => {
    if (orderFilter === "PENDING") return pendingOrders;
    if (orderFilter === "ACTIVE") return activeOrders;
    return [...activeOrders, ...pendingOrders];
  }, [activeOrders, orderFilter, pendingOrders]);
  const selectedOrder = useMemo(
    () =>
      assignments.find((order) => order.orderCode === selectedOrderCode) ||
      activeOrders[0] ||
      pendingOrders[0] ||
      null,
    [activeOrders, assignments, pendingOrders, selectedOrderCode],
  );

  useEffect(() => {
    if (selectedOrder) {
      setPaymentMethod(selectedOrder.paymentMethod || "CASH");
      setIsPaidConfirm(selectedOrder.isPaid || false);
    }
  }, [selectedOrder]);

  function getMapMode(order) {
    if (order?.status === "FAILED" || order?.status === "RETURNING") {
      return "TO_RETURN";
    }
    if (["PICKED_UP", "DELIVERING"].includes(order?.status)) {
      return "TO_DROPOFF";
    }
    return "TO_PICKUP";
  }

  async function handleStatusChange(nextStatus) {
    if (!selectedOrder) return;
    setLoading(true);
    setError("");
    try {
      const failureReason =
        nextStatus === "FAILED" ? customReason.trim() || selectedReason : "";
      await updateAssignmentStatus(selectedOrder.orderCode, {
        status: nextStatus,
        note: note.trim(),
        failureReason,
        paymentMethod,
        isPaid:
          nextStatus === "DELIVERED" ? isPaidConfirm : selectedOrder.isPaid,
      });
      setNote("");
      setCustomReason("");
      if (await loadAll(selectedOrder.orderCode)) {
        toast.success(
          `Đơn ${selectedOrder.orderCode}: ${STATUS_LABELS[nextStatus] || nextStatus}.`,
        );
      }
    } catch (actionError) {
      setError(actionError.message);
      toast.error(actionError.message || "Không thể cập nhật đơn hàng.");
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkNotificationRead(notification) {
    if (notification.readAt) return true;
    try {
      await markDriverNotificationRead(notification._id);
      setNotifications((current) =>
        current.map((item) =>
          item._id === notification._id
            ? { ...item, readAt: new Date().toISOString() }
            : item,
        ),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      return true;
    } catch (readError) {
      toast.error(readError.message || "Không thể cập nhật thông báo.");
      return false;
    }
  }

  async function handleMarkAllNotificationsRead() {
    try {
      await markAllDriverNotificationsRead();
      const readAt = new Date().toISOString();
      setNotifications((current) =>
        current.map((item) => ({ ...item, readAt: item.readAt || readAt })),
      );
      setUnreadCount(0);
    } catch (readError) {
      toast.error(readError.message || "Không thể cập nhật thông báo.");
    }
  }

  async function handleOpenNotification(notification) {
    if (!(await handleMarkNotificationRead(notification))) return;

    setSelectedOrderCode(notification.orderCode);
    setActiveTab("ACTIVE");
    setNotificationsOpen(false);
    await loadAll(notification.orderCode);
  }

  async function handleDriverStatusChange(nextStatus) {
    setLoading(true);
    try {
      const updated = await updateDriverStatus(nextStatus);
      setProfile((current) => ({ ...current, ...updated }));
      setSavedProfile((current) => ({ ...current, ...updated }));
      setAuthUser(updated);
      await loadAll(selectedOrderCode);
      toast.success(
        updated.driverStatus === "BUSY"
          ? "Tài xế đang giao các đơn đã nhận."
          : updated.driverStatus === "ONLINE"
            ? "Đã bật hoạt động."
            : "Đã chuyển sang OFFLINE.",
      );
    } catch (actionError) {
      toast.error(actionError.message || "Không thể thay đổi trạng thái.");
      setError(actionError.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAutoAcceptChange(nextValue) {
    setLoading(true);
    try {
      const updated = await updateAutoAccept(nextValue);
      setProfile((current) => ({ ...current, ...updated }));
      setSavedProfile((current) => ({ ...current, ...updated }));
      setAuthUser(updated);
      await loadAll(selectedOrderCode);
      toast.success(nextValue
        ? "Đã bật tự động nhận đơn."
        : "Đã tắt tự động nhận đơn.");
    } catch (actionError) {
      toast.error(actionError.message || "Không thể thay đổi chế độ nhận đơn.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAcceptOrder(orderId) {
    setLoading(true);
    try {
      await acceptAvailableOrder(orderId);
      toast.success("Nhận đơn thành công.");
      await loadAll();
    } catch (actionError) {
      toast.error(actionError.message || "Không thể nhận đơn.");
      setError(actionError.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const updatedProfile = await saveDriverProfile(profile);
      setProfile(updatedProfile);
      setSavedProfile(updatedProfile);
      setAuthUser(updatedProfile);
      toast.success("Đã lưu thông tin tài xế.");
    } catch (actionError) {
      toast.error(actionError.message || "Không thể lưu thông tin tài xế.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    await signOut();
    navigate("/signin", { replace: true });
  }

  const navigation = [
    { key: "ACTIVE", label: "Tổng quan", icon: Home },
    { key: "HISTORY", label: "Lịch sử giao hàng", icon: Clock3 },
    { key: "PROFILE", label: "Hồ sơ cá nhân", icon: UserRound },
  ];

  return (
    <div className="min-h-screen bg-muted/40 text-foreground">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-card p-4 lg:flex">
          <Brand className="mb-9 px-2 pt-2" logoClassName="h-10 w-10" />
          <nav className="space-y-1">
            {navigation.map(({ key, label, icon: Icon }) => (
              <button
                type="button"
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                  activeTab === key
                    ? "bg-secondary text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-2xl bg-secondary/70 p-4 text-center">
            <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-2xl bg-card text-primary">
              <Truck size={36} />
            </div>
            <p className="text-sm font-semibold text-foreground">
              Cố gắng lên nhé!
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Mỗi chuyến giao là một niềm vui.
            </p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur sm:px-7">
            <Brand
              className="lg:hidden"
              logoClassName="h-9 w-9"
              textClassName="text-lg"
            />
            <button
              type="button"
              onClick={() => setActiveTab("PROFILE")}
              className="hidden items-center gap-3 rounded-xl text-left lg:flex"
              aria-label="Mở hồ sơ tài xế"
            >
              <Avatar
                src={profile.avatarUrl}
                name={profile.displayName}
                size="h-11 w-11"
              />
              <div>
                <p className="text-sm font-bold">{profile.displayName}</p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  Tài xế
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isDriverActive ? "bg-green-500" : "bg-gray-400"
                    }`}
                  />
                  {driverStatusLabel}
                </p>
              </div>
            </button>
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="flex min-w-0 flex-col lg:hidden">
                <p className="max-w-40 truncate text-sm font-semibold">
                  {profile.displayName}
                </p>
                <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isDriverActive ? "bg-green-500" : "bg-gray-400"
                    }`}
                  />
                  {driverStatusLabel}
                </p>
              </div>
              <button
                type="button"
                aria-label="Làm mới dữ liệu"
                onClick={() => loadAll(selectedOrderCode)}
                disabled={loading}
                className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-primary disabled:opacity-50"
              >
                <RefreshCw
                  size={18}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
              <div className="relative">
                <button
                  type="button"
                  aria-label="Thông báo"
                  aria-expanded={notificationsOpen}
                  onClick={() => {
                    const opening = !notificationsOpen;
                    setNotificationsOpen(opening);
                    if (opening) loadNotifications(true);
                  }}
                  className="relative rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-primary"
                >
                  <Bell size={19} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
                {notificationsOpen && (
                  <section
                    aria-label="Danh sách thông báo"
                    className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
                  >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <h2 className="font-bold">Thông báo</h2>
                      <button
                        type="button"
                        onClick={handleMarkAllNotificationsRead}
                        disabled={!unreadCount}
                        className="text-xs font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Đánh dấu tất cả đã đọc
                      </button>
                    </div>
                    {notificationError && (
                      <p
                        role="alert"
                        className="px-4 py-3 text-xs text-destructive"
                      >
                        {notificationError}
                      </p>
                    )}
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                          Chưa có thông báo đơn hàng.
                        </p>
                      ) : (
                        notifications.map((notification) => (
                          <article
                            key={notification._id}
                            className={`border-b border-border/70 px-4 py-3 last:border-0 ${
                              notification.readAt ? "" : "bg-secondary/40"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenNotification(notification)
                              }
                              className="w-full text-left"
                            >
                              <span className="flex items-start gap-2">
                                {!notification.readAt && (
                                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-semibold">
                                    {notification.title}
                                  </span>
                                  <span className="mt-0.5 block text-xs text-muted-foreground">
                                    {notification.message}
                                  </span>
                                  <time className="mt-1 block text-[10px] text-muted-foreground">
                                    {new Date(
                                      notification.eventAt,
                                    ).toLocaleString("vi-VN")}
                                  </time>
                                </span>
                              </span>
                            </button>
                            {!notification.readAt && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMarkNotificationRead(notification)
                                }
                                className="ml-4 mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                              >
                                <CheckCheck size={13} />
                                Đánh dấu đã đọc
                              </button>
                            )}
                          </article>
                        ))
                      )}
                    </div>
                  </section>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("PROFILE")}
                aria-label="Mở hồ sơ tài xế"
                className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Avatar
                  src={profile.avatarUrl}
                  name={profile.displayName}
                  size="h-9 w-9"
                />
              </button>
            </div>
          </header>

          <main className="space-y-5 p-4 sm:p-6 lg:p-8">
            <nav className="flex gap-2 overflow-x-auto lg:hidden">
              {navigation.map(({ key, label, icon: Icon }) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                    activeTab === key
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-muted-foreground"
                  }`}
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
            </nav>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
              >
                {error}
              </div>
            )}

            {activeTab === "ACTIVE" && (
              <>
                <section className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold">Trạng thái hoạt động</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {driverStatusLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={loading || !profile.driverStatus}
                        onClick={() =>
                          handleDriverStatusChange(
                            profile.driverStatus === "OFFLINE" ? "ONLINE" : "OFFLINE",
                          )
                        }
                        className={`relative h-7 w-12 rounded-full transition ${
                          isDriverActive ? "bg-green-600" : "bg-gray-300"
                        }`}
                        aria-label="Bật hoặc tắt hoạt động"
                      >
                        <span
                          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                            isDriverActive ? "left-6" : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold">Tự động nhận đơn</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {profile.driverStatus === "OFFLINE"
                            ? "Bạn cần bật trạng thái hoạt động trước"
                            : profile.autoAcceptOrders
                              ? "Bật: hệ thống tự phân công đơn phù hợp"
                              : "Tắt: bạn chủ động nhận đơn trong danh sách"}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={
                          loading ||
                          profile.driverStatus === "OFFLINE" ||
                          !profile.driverStatus
                        }
                        onClick={() => handleAutoAcceptChange(!profile.autoAcceptOrders)}
                        className={`relative h-7 w-12 rounded-full transition ${
                          profile.autoAcceptOrders ? "bg-primary" : "bg-gray-300"
                        }`}
                        aria-label="Bật hoặc tắt tự động nhận đơn"
                      >
                        <span
                          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                            profile.autoAcceptOrders ? "left-6" : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </section>

                <section className="grid gap-3 sm:grid-cols-3">
                  <StatCard
                    icon={ClipboardList}
                    label="Đơn chờ giao"
                    value={driverQueue.waiting?.length || 0}
                  />
                  <StatCard
                    icon={Truck}
                    label="Đang giao"
                    value={driverQueue.current ? 1 : 0}
                    tone="blue"
                  />
                  <StatCard
                    icon={Check}
                    label="Đã hoàn thành"
                    value={
                      completedOrders.filter(
                        (order) => order.status === "DELIVERED",
                      ).length
                    }
                  />
                </section>

                {profile.driverStatus !== "OFFLINE" && !profile.autoAcceptOrders && (
                  <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                    <div className="mb-3">
                      <h2 className="text-lg font-bold">Đơn khả dụng</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Đơn READY_FOR_PICKUP chưa có tài xế nhận
                      </p>
                    </div>
                    {availableOrders.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                        Hiện chưa có đơn phù hợp.
                      </p>
                    ) : (
                      <div className="grid gap-3 lg:grid-cols-2">
                        {availableOrders.map((order) => (
                          <article key={order.orderId} className="rounded-xl border border-border p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-bold">{order.orderCode}</p>
                                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                  {order.dropoffAddress}
                                </p>
                              </div>
                              <p className="text-sm font-bold text-primary">
                                {formatMoney(order.codAmount)}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={loading || (driverQueue.activeCount || 0) >= 3}
                              onClick={() => handleAcceptOrder(order.orderId)}
                              className="mt-3 w-full rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                            >
                              Nhận đơn
                            </button>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                <section className="grid items-start gap-5 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.35fr)]">
                  <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h1 className="text-lg font-bold">Đơn được giao</h1>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {pendingOrders.length} đơn mới · {activeOrders.length}{" "}
                          đơn đang xử lý
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label
                          className="sr-only"
                          htmlFor="driver-order-filter"
                        >
                          Lọc đơn
                        </label>
                        <span className="relative">
                          <select
                            id="driver-order-filter"
                            value={orderFilter}
                            onChange={(event) =>
                              setOrderFilter(event.target.value)
                            }
                            className="appearance-none rounded-lg border border-input bg-background py-2 pl-3 pr-8 text-xs font-medium outline-none focus:ring-2 focus:ring-ring"
                          >
                            <option value="ALL">Tất cả</option>
                            <option value="PENDING">Chờ nhận</option>
                            <option value="ACTIVE">Đang xử lý</option>
                          </select>
                          <ChevronDown
                            size={14}
                            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                          />
                        </span>
                      </div>
                    </div>

                    {visibleOrders.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
                        <ClipboardList
                          className="mx-auto mb-2 text-muted-foreground"
                          size={26}
                        />
                        <p className="text-sm font-medium">
                          Chưa có đơn hàng phù hợp
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Đơn mới sẽ xuất hiện tại đây.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {visibleOrders.map((order) => {
                          const isSelected =
                            selectedOrder?.orderCode === order.orderCode;
                          return (
                            <article
                              key={order.orderCode}
                              className={`rounded-xl border p-3 transition ${
                                isSelected
                                  ? "border-primary/40 bg-secondary/70"
                                  : "border-border hover:bg-muted/60"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedOrderCode(order.orderCode)
                                }
                                className="w-full text-left"
                              >
                                <span className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-bold">
                                    {order.orderCode}
                                  </span>
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                      order.status === "PENDING"
                                        ? "bg-amber-50 text-amber-700"
                                        : "bg-secondary text-primary"
                                    }`}
                                  >
                                    {STATUS_LABELS[order.status] ||
                                      order.status}
                                  </span>
                                </span>
                                <span className="mt-2 flex items-start justify-between gap-3">
                                  <span className="flex min-w-0 items-start gap-1.5 text-xs text-muted-foreground">
                                    <MapPin
                                      size={14}
                                      className="mt-0.5 shrink-0 text-foreground"
                                    />
                                    <span className="line-clamp-2">
                                      {order.dropoffAddress}
                                    </span>
                                  </span>
                                  <span className="shrink-0 text-xs font-bold">
                                    {formatMoney(order.codAmount)}
                                  </span>
                                </span>
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {!selectedOrder ? (
                    <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
                      Chọn đơn hàng để xem thông tin và cập nhật trạng thái.
                    </div>
                  ) : (
                    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">
                            CHI TIẾT ĐƠN HÀNG
                          </p>
                          <h2 className="mt-1 text-xl font-bold">
                            {selectedOrder.orderCode}
                          </h2>
                          <p className="mt-1 text-sm font-semibold text-primary">
                            {STATUS_LABELS[selectedOrder.status] ||
                              selectedOrder.status}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">
                            Tổng tiền
                          </p>
                          <p className="text-xl font-bold text-primary">
                            {formatMoney(selectedOrder.codAmount)}
                          </p>
                        </div>
                      </div>

                      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
                        <DeliveryMap
                          order={selectedOrder}
                          mode={getMapMode(selectedOrder)}
                        />
                        <DeliveryProgress
                          status={selectedOrder.status}
                          history={selectedOrder.statusHistory || []}
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-muted/50 p-3.5">
                          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                            <MapPin size={14} className="text-primary" /> Điểm
                            lấy hàng
                          </p>
                          <p className="text-xs leading-5 text-muted-foreground">
                            {selectedOrder.pickupAddress}
                          </p>
                          <p className="mt-2 text-xs font-medium">
                            {selectedOrder.itemsSummary || "Đơn đồ ăn"}
                          </p>
                        </div>
                        <div className="rounded-xl bg-muted/50 p-3.5">
                          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold">
                            <CircleUserRound
                              size={14}
                              className="text-primary"
                            />{" "}
                            Người nhận
                          </p>
                          <p className="text-xs font-semibold">
                            {selectedOrder.customerName}
                          </p>
                          <a
                            href={`tel:${selectedOrder.customerPhone}`}
                            className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <Phone size={12} /> {selectedOrder.customerPhone}
                          </a>
                          <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            {selectedOrder.dropoffAddress}
                          </p>
                        </div>
                      </div>

                      {
                        <>
                          <label className="block text-xs font-semibold">
                            Ghi chú thao tác
                            <input
                              type="text"
                              value={note}
                              onChange={(event) => setNote(event.target.value)}
                              placeholder="Thêm ghi chú cho đơn hàng..."
                              className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
                            />
                          </label>

                          {["ASSIGNED", "READY_FOR_PICKUP"].includes(
                            selectedOrder.status,
                          ) && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange("PICKED_UP")}
                              disabled={loading}
                              className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                            >
                              Xác nhận đã lấy món
                            </button>
                          )}
                          {selectedOrder.status === "PICKED_UP" && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange("DELIVERING")}
                              disabled={loading}
                              className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                            >
                              Bắt đầu giao hàng
                            </button>
                          )}
                          {selectedOrder.status === "DELIVERING" && (
                            <div className="space-y-3 rounded-xl border border-border p-4">
                              <p className="text-sm font-bold">
                                Xác nhận giao hàng
                              </p>
                              <div className="flex flex-wrap gap-4 text-xs">
                                <label className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name="payment"
                                    checked={paymentMethod === "CASH"}
                                    onChange={() => setPaymentMethod("CASH")}
                                  />
                                  Tiền mặt (COD)
                                </label>
                              </div>
                              <label className="flex items-start gap-2 text-xs text-muted-foreground">
                                <input
                                  type="checkbox"
                                  checked={isPaidConfirm}
                                  onChange={(event) =>
                                    setIsPaidConfirm(event.target.checked)
                                  }
                                  className="mt-0.5 accent-primary"
                                />
                                Tôi xác nhận đã nhận đủ thanh toán / đơn đã được
                                thanh toán.
                              </label>
                              <button
                                type="button"
                                onClick={() => handleStatusChange("DELIVERED")}
                                disabled={loading || !isPaidConfirm}
                                className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                              >
                                Xác nhận đã giao
                              </button>
                              <div className="space-y-2 border-t border-border pt-3">
                                <p className="text-xs font-semibold text-destructive">
                                  Không giao được đơn?
                                </p>
                                <select
                                  value={selectedReason}
                                  onChange={(event) =>
                                    setSelectedReason(event.target.value)
                                  }
                                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs"
                                >
                                  {FAILURE_REASONS.map((reason) => (
                                    <option key={reason}>{reason}</option>
                                  ))}
                                </select>
                                <input
                                  value={customReason}
                                  onChange={(event) =>
                                    setCustomReason(event.target.value)
                                  }
                                  placeholder="Hoặc nhập lý do khác..."
                                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange("FAILED")}
                                  disabled={loading}
                                  className="w-full rounded-lg border border-destructive/30 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/5"
                                >
                                  Báo giao không thành công
                                </button>
                              </div>
                            </div>
                          )}
                          {selectedOrder.status === "FAILED" && (
                            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                              <p className="text-sm font-semibold text-amber-900">
                                Lý do:{" "}
                                {selectedOrder.failureReason || "Không rõ"}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleStatusChange("RETURNING")}
                                disabled={loading}
                                className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground"
                              >
                                Bắt đầu hoàn trả về quán
                              </button>
                            </div>
                          )}
                          {selectedOrder.status === "RETURNING" && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange("RETURNED")}
                              disabled={loading}
                              className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
                            >
                              Xác nhận đã hoàn trả về quán
                            </button>
                          )}
                        </>
                      }

                      <div className="border-t border-border pt-3">
                        <h3 className="mb-2 text-xs font-bold">
                          Lịch sử trạng thái
                        </h3>
                        <div className="space-y-2">
                          {(selectedOrder.statusHistory || []).map(
                            (entry, index) => (
                              <div
                                key={`${entry.status}-${entry.timestamp || index}`}
                                className="flex flex-wrap justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs"
                              >
                                <span>
                                  <strong>
                                    {STATUS_LABELS[entry.status] ||
                                      entry.status}
                                  </strong>
                                  {entry.note ? ` — ${entry.note}` : ""}
                                </span>
                                <time className="text-muted-foreground">
                                  {entry.timestamp
                                    ? new Date(entry.timestamp).toLocaleString(
                                        "vi-VN",
                                      )
                                    : ""}
                                </time>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              </>
            )}

            {activeTab === "HISTORY" && (
              <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-lg font-bold">Lịch sử giao hàng</h1>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Các đơn đã hoàn thành hoặc kết thúc.
                    </p>
                  </div>
                  <label className="relative">
                    <span className="sr-only">Lọc lịch sử</span>
                    <select
                      value={historyFilter}
                      onChange={(event) => setHistoryFilter(event.target.value)}
                      className="appearance-none rounded-lg border border-input bg-background py-2 pl-3 pr-8 text-xs font-medium"
                    >
                      <option value="ALL">Tất cả</option>
                      <option value="DELIVERED">Giao thành công</option>
                      <option value="FAILED_RETURN">Hoàn trả / Đã hủy</option>
                    </select>
                    <ChevronDown
                      size={14}
                      className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                    />
                  </label>
                </div>
                {historyOrders.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    Chưa có đơn nào trong lịch sử.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {historyOrders.map((order) => (
                      <article
                        key={order.orderCode}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold">{order.orderCode}</p>
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                order.status === "DELIVERED"
                                  ? "bg-secondary text-primary"
                                  : "bg-destructive/10 text-destructive"
                              }`}
                            >
                              {STATUS_LABELS[order.status] || order.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {order.customerName} · {order.dropoffAddress}
                          </p>
                          {order.failureReason && (
                            <p className="mt-1 text-xs text-destructive">
                              {order.failureReason}
                            </p>
                          )}
                        </div>
                        <p className="font-bold">
                          {formatMoney(order.codAmount)}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "PROFILE" && (
              <DriverProfileForm
                profile={profile}
                setProfile={setProfile}
                onSave={handleSaveProfile}
                onCancel={() => setProfile(savedProfile || profile)}
                onLogout={handleLogout}
                saving={savingProfile}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
